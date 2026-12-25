import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2559 review87 (X-35 heavy gate): khóa bằng chứng gate thật tại
 * base V2.2 24ca55f22 — full unit + tsc + lint chạy một lượt dưới
 * flock, build chỉ khi RAM available >= 1400MB heap1024. Test này
 * chỉ đọc file tĩnh, không tự chạy gate nặng; số đếm inventory do
 * lock dot-2548 + docs/test-deploy-matrix.md giữ.
 */
const appRoot = join(__dirname, '..', '..');
const pkg = JSON.parse(readFileSync(join(appRoot, 'package.json'), 'utf8')) as {
  scripts: Record<string, string>;
};
const doc = readFileSync(join(appRoot, 'docs/test-deploy-matrix.md'), 'utf8');

describe('dot-2559 X-35 heavy gate lock', () => {
  it('package.json đủ script gate: test/typecheck/lint/build/count:inventory', () => {
    expect(pkg.scripts.test).toBe('vitest run');
    expect(pkg.scripts.typecheck).toBe('tsc --noEmit -p tsconfig.json');
    expect(pkg.scripts.lint).toBe('eslint src tests');
    expect(pkg.scripts.build).toBe('next build');
    expect(pkg.scripts['count:inventory']).toBe('node scripts/count-inventory.mjs');
    expect(existsSync(join(appRoot, 'scripts/count-inventory.mjs'))).toBe(true);
  });

  it('ma trận ghi gate flock + RAM 1400 + heap1024, không ép build dưới gate', () => {
    expect(doc).toContain('flock');
    expect(doc).toContain('1400MB');
    expect(doc).toContain('--max-old-space-size=1024');
    expect(doc).toContain('không ép build');
  });

  it('ma trận ghi bằng chứng heavy gate dot-2559 và không tự promote X-35', () => {
    expect(doc).toContain('dot-2559');
    expect(doc).toContain('không tự promote');
    expect(doc).toContain('X-35');
  });
});
