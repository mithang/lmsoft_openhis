import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sessionSecret } from '../../src/lib/env';

/**
 * dot-2529 review77 (X-32 residual 1+2 từ docs/config-matrix.md dot-2525):
 * - Residual 1: `.env.local.example` phải đủ mọi env ở §2 ma trận
 *   (chỉ tên key + placeholder, tuyệt đối không secret thật);
 *   NODE_ENV/NODE_OPTIONS là runtime nên chỉ ghi dạng comment,
 *   không để dòng active kẻo copy sang production.
 * - Residual 2: `sessionSecret()` fail-closed ở production khi thiếu
 *   BFF_SESSION_SECRET hoặc còn giá trị mặc định dev; ngoài production
 *   giữ mặc định dev để chạy local. Không đổi kiến trúc SSO/session.
 * Thêm env vào ma trận mà quên example (hoặc ngược lại) thì FAIL.
 */

const appRoot = join(__dirname, '..', '..');
const matrix = readFileSync(join(appRoot, 'docs', 'config-matrix.md'), 'utf8');
const example = readFileSync(join(appRoot, '.env.local.example'), 'utf8');

/** Tên env ở §2 ma trận: dòng bảng | `ENV` | ... | giữa "## 2." và "## 3.". */
function matrixEnvNames(markdown: string): string[] {
  const section = markdown.split(/^## 2\./m)[1]?.split(/^## 3\./m)[0] ?? '';
  return [...section.matchAll(/^\|\s*`([A-Z][A-Z0-9_]*)`\s*\|/gm)].map(
    (m) => m[1],
  );
}

interface ExampleEntry {
  key: string;
  value: string;
  commented: boolean;
}

function exampleEntries(text: string): ExampleEntry[] {
  const entries: ExampleEntry[] = [];
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim();
    const active = line.match(/^([A-Z][A-Z0-9_]*)=(.*)$/);
    if (active) {
      entries.push({ key: active[1], value: active[2].trim(), commented: false });
      continue;
    }
    const commented = line.match(/^#\s*([A-Z][A-Z0-9_]*)=(.*)$/);
    if (commented) {
      entries.push({
        key: commented[1],
        value: commented[2].trim(),
        commented: true,
      });
    }
  }
  return entries;
}

const RUNTIME_ONLY = ['NODE_ENV', 'NODE_OPTIONS'];
const SECRET_KEYS = [
  'BFF_SESSION_SECRET',
  'SVC_NEXTJS_PASSWORD',
  'REDIS_PASSWORD',
  'BASEHOSP_E2E_PASSWORD',
];

describe('dot2529 .env.local.example đủ env theo config-matrix §2', () => {
  const matrixEnvs = matrixEnvNames(matrix);
  const entries = exampleEntries(example);
  const active = entries.filter((e) => !e.commented);
  const commented = entries.filter((e) => e.commented);

  it('ma trận §2 có đủ 18 env (khóa mốc dot-2525)', () => {
    expect(matrixEnvs).toHaveLength(18);
    expect(new Set(matrixEnvs).size).toBe(18);
  });

  it('mọi env ma trận đều có mặt trong example, không thừa key lạ', () => {
    const exampleKeys = entries.map((e) => e.key);
    expect([...exampleKeys].sort()).toEqual([...matrixEnvs].sort());
  });

  it('env vận hành active đúng 1 lần; runtime chỉ dạng comment', () => {
    const activeKeys = active.map((e) => e.key);
    expect(new Set(activeKeys).size).toBe(activeKeys.length);
    for (const key of RUNTIME_ONLY) {
      expect(activeKeys).not.toContain(key);
      expect(commented.map((e) => e.key)).toContain(key);
    }
    expect(activeKeys.sort()).toEqual(
      matrixEnvs.filter((k) => !RUNTIME_ONLY.includes(k)).sort(),
    );
  });

  it('secret trong example chỉ là placeholder, không giá trị thật', () => {
    for (const key of [...SECRET_KEYS, 'SVC_NEXTJS_ACCOUNT']) {
      const entry = active.find((e) => e.key === key);
      expect(entry, `thiếu ${key}`).toBeDefined();
      expect(
        entry?.value === '' ||
          /change-me|placeholder|__[a-z_]+__/i.test(entry?.value ?? ''),
        `${key} phải là placeholder`,
      ).toBe(true);
    }
  });

  it('không secret nào nằm ở biến public phía client', () => {
    for (const entry of entries) {
      if (entry.key.startsWith('NEXT_PUBLIC_')) {
        expect(entry.key).not.toMatch(/SECRET|PASSWORD|TOKEN/);
      }
    }
  });
});

describe('dot2529 sessionSecret fail-closed ở production', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('production + thiếu BFF_SESSION_SECRET -> throw rõ ràng', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    expect(() => sessionSecret()).toThrow(/BFF_SESSION_SECRET/);
  });

  it('production + mặc định dev -> throw, không dùng secret biết trước', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', 'dev-only-change-me');
    expect(() => sessionSecret()).toThrow(/BFF_SESSION_SECRET/);
  });

  it('production + secret riêng qua env -> dùng đúng giá trị đó', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', 'test-only-secret-value-du-dai-32-ky-tu');
    expect(sessionSecret()).toBe('test-only-secret-value-du-dai-32-ky-tu');
  });

  it('ngoài production + thiếu -> mặc định dev cho local', () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    expect(sessionSecret()).toBe('dev-only-change-me');
  });

  it('ngoài production + có env -> ưu tiên env', () => {
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('BFF_SESSION_SECRET', 'local-override');
    expect(sessionSecret()).toBe('local-override');
  });
});
