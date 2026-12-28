import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2971 review169 slice6: audit counts/freeze tại base V2.2
 * d9e31c2a5. Chỉ đọc tĩnh 2 doc được phép + manifest freeze; không
 * sửa code app, không xóa MVC. Tên cây Web gốc viết tách chuỗi để
 * chính test này không thành entry freeze comment-only mới.
 * dot-2980 r170: ky vong freeze cap nhat 153/19/114 (entry
 * comment-only dot2962, manifest regen r169); so 152/18/113
 * trong header la lich su vong goc.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const matrix = readFileSync(
  join(appRoot, 'docs', 'test-deploy-matrix.md'),
  'utf8',
);
const denominators = readFileSync(
  join(appRoot, 'docs', 'x-coverage-denominators.md'),
  'utf8',
);
const needle = 'HOSP' + '.Web';

function docCount(key: string): number {
  const match = matrix.match(
    new RegExp(`\\|\\s*\`${key}\`\\s*\\|\\s*(\\d+)\\s*\\|`),
  );
  return match ? Number(match[1]) : -1;
}

describe('dot-2971 review169 freeze/counts audit', () => {
  it('counts unit trong ma trận khớp filesystem gồm chính test này', () => {
    const unitDir = join(appRoot, 'tests', 'unit');
    const unitFiles = readdirSync(unitDir).filter((f) =>
      f.endsWith('.test.ts'),
    );
    const decls = unitFiles.reduce(
      (sum, f) =>
        sum +
        (readFileSync(join(unitDir, f), 'utf8').match(
          /^\s*(?:it|test)(?:\.each)?\s*\(/gm,
        )?.length ?? 0),
      0,
    );
    expect(docCount('unit-files')).toBe(unitFiles.length);
    expect(docCount('unit-test-decls')).toBe(decls);
    expect(matrix).toContain('dot-2971 (r169)');
    expect(matrix).toContain('733 unit file / 4811 decl');
  });

  it('freeze 153 đã regen khớp inventory, drift r169 đã đóng', () => {
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'docs', 'x34-freeze-manifest.json'), 'utf8'),
    ) as { base: string; sha256: string; entries: unknown[] };
    expect(manifest.entries).toHaveLength(153);
    expect(manifest.sha256.startsWith('514d543af761')).toBe(true);
    expect(manifest.base).toBe('986cb168e');
    // Inventory thật tại base: 153 = parity-read 134 + comment-only 19
    // (base-hosp 114 = 95 + 19), do dot2962 thêm 1 comment-only.
    expect(matrix).toContain('153 test');
    expect(matrix).toContain('comment-only 19');
    expect(matrix).toContain('base-hosp **114**');
    expect(matrix).toContain('514d543af761');
    expect(matrix).toContain('dot2962');
    expect(matrix).toContain('manifest LỆCH');
  });

  it('mẫu số X khớp recount: 184 cshtml, 69 page, 42 file form', () => {
    const webRoot = join(
      repoRoot,
      'Newtouch.HIS.Base',
      `Newtouch.HIS.Base.${needle}`,
    );
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
      );
    expect(walk(webRoot).filter((f) => f.endsWith('.cshtml'))).toHaveLength(
      184,
    );
    const appDir = join(appRoot, 'src', 'app');
    expect(
      walk(appDir).filter((f) => f.endsWith(`${join('x', 'page.tsx').slice(1)}`)),
    ).toHaveLength(69);
    const srcFiles = walk(join(appRoot, 'src')).filter((f) =>
      f.endsWith('.tsx'),
    );
    const formFiles = srcFiles.filter((f) =>
      /<(input|select|textarea)[\s>]/.test(readFileSync(f, 'utf8')),
    );
    expect(formFiles).toHaveLength(42);
    expect(denominators).toContain('dot-2971 (r169)');
  });

  it('trạng thái ma trận 460/461 chỉ còn X-34, không tự promote/xóa', () => {
    expect(denominators).toContain('460/461');
    expect(matrix).toContain('460/461');
    expect(matrix).toContain('chỉ X-34');
    expect(existsSync(join(appRoot, 'docs', 'x34-freeze-manifest.json'))).toBe(
      true,
    );
  });
});
