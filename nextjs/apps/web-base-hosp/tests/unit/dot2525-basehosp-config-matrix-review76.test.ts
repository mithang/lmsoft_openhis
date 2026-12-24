import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2525 review76 (X-32 config matrix): đối chiếu TÊN key trong
 * Newtouch.HIS.Base.HOSP.Web/appsettings.json với env của Next
 * web-base-hosp. Test chỉ đọc tên key (không bao giờ in/assert giá trị,
 * nhất là secret) và khóa docs/config-matrix.md khớp hai phía:
 * - mọi leaf key gốc có đúng 1 dòng ma trận với disposition rõ
 *   (ÁNH XẠ env / KHÔNG ÁP DỤNG / GIỮ Ở BACKEND .NET / HẰNG SỐ CODE);
 * - mọi env Next (src/tests/config/example/run-script) có dòng ngược;
 * - secret chỉ env server, không NEXT_PUBLIC_, docs không chứa giá trị.
 * Thêm key/env mới mà không cập nhật ma trận thì FAIL có chủ đích.
 * Không tự promote X-32 — parent quyết sau review + live-check.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const docPath = join(appRoot, 'docs', 'config-matrix.md');
const doc = existsSync(docPath) ? readFileSync(docPath, 'utf8') : '';
const readme = readFileSync(join(appRoot, 'README.md'), 'utf8');

function leafKeyPatterns(value: unknown, prefix = ''): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((item) => leafKeyPatterns(item, `${prefix}[*]`));
  }
  if (value !== null && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).flatMap(
      ([key, child]) =>
        leafKeyPatterns(child, prefix ? `${prefix}:${key}` : key),
    );
  }
  return [prefix];
}

const appsettings = JSON.parse(
  readFileSync(
    join(
      repoRoot,
      'Newtouch.HIS.Base',
      'Newtouch.HIS.Base.HOSP.Web',
      'appsettings.json',
    ),
    'utf8',
  ),
) as Record<string, unknown>;
const originalKeys = [...new Set(leafKeyPatterns(appsettings))].sort();
const dbConfCount = (
  (appsettings.BusinessDB as Record<string, unknown>).DBConf as unknown[]
).length;

/** Dòng bảng markdown: | `key` | ... | -> Map key -> cả dòng. */
function tableRows(markdown: string): Map<string, string> {
  const rows = new Map<string, string>();
  for (const line of markdown.split('\n')) {
    const match = line.match(/^\|\s*`([^`]+)`\s*\|/);
    if (match) rows.set(match[1], line);
  }
  return rows;
}
const rows = tableRows(doc);
const DISPOSITIONS = [
  'ÁNH XẠ',
  'KHÔNG ÁP DỤNG',
  'GIỮ Ở BACKEND .NET',
  'HẰNG SỐ CODE',
];

function scanEnvRefs(dir: string, found: Set<string>): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules') scanEnvRefs(path, found);
    } else if (/\.(ts|tsx|mjs|sh)$/.test(entry.name)) {
      const text = readFileSync(path, 'utf8');
      for (const m of text.matchAll(/process\.env\.([A-Z_][A-Z0-9_]*)/g)) {
        found.add(m[1]);
      }
    }
  }
}

const nextEnvNames = new Set<string>();
scanEnvRefs(join(appRoot, 'src'), nextEnvNames);
scanEnvRefs(join(appRoot, 'tests'), nextEnvNames);
for (const file of [
  'next.config.ts',
  'playwright.config.ts',
  'vitest.config.ts',
  'run-staging-dot109.sh',
]) {
  const text = readFileSync(join(appRoot, file), 'utf8');
  for (const m of text.matchAll(/process\.env\.([A-Z_][A-Z0-9_]*)/g)) {
    nextEnvNames.add(m[1]);
  }
  for (const m of text.matchAll(/\b([A-Z][A-Z0-9_]{3,})=/g)) {
    nextEnvNames.add(m[1]);
  }
}
for (const line of readFileSync(
  join(appRoot, '.env.local.example'),
  'utf8',
).split('\n')) {
  const match = line.match(/^([A-Z_][A-Z0-9_]*)=/);
  if (match) nextEnvNames.add(match[1]);
}

const ORIGINAL_SECRET_KEYS = [
  'BusinessConfig:LoginUser_Default_Password',
  'BusinessDB:DBConf[*]:DBConn',
  'RedisConfig:Connection',
  'Token_ApiManage',
];
const NEXT_SECRET_ENVS = [
  'BASEHOSP_E2E_PASSWORD',
  'BFF_SESSION_SECRET',
  'REDIS_PASSWORD',
  'SVC_NEXTJS_PASSWORD',
];

describe('dot-2525 X-32 config matrix HOSP.Web -> Next web-base-hosp', () => {
  it('docs/config-matrix.md tồn tại, ghi nguyên tắc chỉ tên key + không tự promote', () => {
    expect(existsSync(docPath)).toBe(true);
    expect(doc).toContain('X-32');
    expect(doc).toContain('chỉ tên key');
    expect(doc).toContain('không ghi giá trị');
    expect(doc).toContain('không tự promote');
    expect(readme).toContain('docs/config-matrix.md');
  });

  it('mọi leaf key appsettings gốc có đúng 1 dòng ma trận (39 pattern, DBConf gộp [*])', () => {
    expect(originalKeys).toHaveLength(39);
    expect(dbConfCount).toBe(7);
    expect(doc).toContain('7 mục DBConf');
    const documented = originalKeys.filter((key) => rows.has(key));
    expect(documented).toEqual(originalKeys);
  });

  it('mỗi key gốc có disposition rõ; ÁNH XẠ thì nêu env, còn lại nêu lý do', () => {
    for (const key of originalKeys) {
      const row = rows.get(key) ?? '';
      const disposition = DISPOSITIONS.find((d) => row.includes(d));
      expect(disposition, key).toBeTruthy();
      if (disposition === 'ÁNH XẠ') {
        expect(row, key).toMatch(/`[A-Z_][A-Z0-9_]*`/);
      } else {
        // Lý do sau disposition phải đủ dài, không ghi cụt.
        const reason = row.split(disposition as string)[1] ?? '';
        expect(reason.trim().length, key).toBeGreaterThan(30);
      }
    }
  });

  it('key secret gốc: ghi SECRET + chỉ env, không NEXT_PUBLIC_', () => {
    for (const key of ORIGINAL_SECRET_KEYS) {
      const row = rows.get(key) ?? '';
      expect(row, key).toContain('SECRET');
      expect(row, key).toContain('chỉ env');
      expect(row, key).not.toContain('NEXT_PUBLIC_');
    }
  });

  it('mọi env Next hiện hành có dòng ngược trong ma trận', () => {
    expect(nextEnvNames.size).toBe(18);
    const documented = [...nextEnvNames].filter((name) => rows.has(name));
    expect(documented.sort()).toEqual([...nextEnvNames].sort());
  });

  it('env secret Next: SECRET + chỉ env server; không env public nào mang secret', () => {
    for (const name of NEXT_SECRET_ENVS) {
      const row = rows.get(name) ?? '';
      expect(row, name).toContain('SECRET');
      expect(row, name).toContain('chỉ env');
      expect(row, name).not.toContain('NEXT_PUBLIC_');
    }
    expect(doc).not.toMatch(/NEXT_PUBLIC_[A-Z_]*(SECRET|PASSWORD|TOKEN)/);
  });

  it('docs không chứa giá trị cấu hình/secret (không gán KEY=..., không chuỗi kết nối)', () => {
    expect(doc).not.toMatch(/^[A-Z_][A-Z0-9_]*=\S/m);
    expect(doc).not.toMatch(/Server\s*=|Database\s*=|Uid\s*=|Pwd\s*=/i);
    expect(doc).not.toMatch(/redis:\/\/[^`\s]*@/);
  });

  it('ghi rõ các residual vận hành đã biết, không giấu', () => {
    expect(doc).toContain('SETT_API_URL');
    expect(doc).toContain('không tương đương `BusinessConfig:SitePdsAPIHost`');
    expect(doc).toContain('.env.local.example');
    expect(doc).toContain('BFF_SESSION_SECRET');
    expect(doc).toContain('production bắt buộc');
  });
});
