import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2996 review172 slice6 recount ma tran 460/461 muc (chi
 * X-34 PARTIAL, vong 172, delta 0) + khoa inventory counts base
 * 3211aeb54: unit 746 / family-review-parity 494 / decls 4897.
 * Quy trinh 6 buoc: Planning (recount hang goc 421/96/21 + 39
 * promote; dem lai filesystem base; cleanup 6 wt r171 da merge,
 * giu wt-2987/2988 blocked) -> Review (senior tu approve: chi
 * docs/dot2996-*.md + test nay; khong sua test-deploy-matrix
 * - parent fix sau merge; khoa san base+chinh test nay thay vi
 * tong cung de khong vo khi slice song song them test) ->
 * Development (doc dot2996 + test nay, 5 decl) -> Testing
 * (targeted vitest + eslint) -> Review (recount/counts/cleanup
 * doi chieu base) -> Publishing (commit local cho parent;
 * khong merge/push/xoa MVC/deploy/login, HO71 khong dung).
 */

const appRoot = join(__dirname, '..', '..');
const doc = readFileSync(
  join(appRoot, 'docs', 'dot2996-matrix-counts-r172.md'),
  'utf8',
);
const inventory = readFileSync(
  join(appRoot, 'docs', 'test-deploy-matrix.md'),
  'utf8',
);
const unitDir = join(appRoot, 'tests', 'unit');
const unitFiles = readdirSync(unitDir)
  .filter((f) => f.endsWith('.test.ts'))
  .sort();
const familyFiles = unitFiles.filter(
  (f) => /review\d+/.test(f) && !f.includes('review83-test-deploy'),
);
const decls = unitFiles.reduce((total, file) => {
  const source = readFileSync(join(unitDir, file), 'utf8');
  return (
    total +
    (source.match(/^\s*(?:it|test)(?:\.each)?\s*\(/gm) ?? []).length
  );
}, 0);
const ownSource = readFileSync(
  join(unitDir, 'dot2996-basehosp-review172-matrix-counts.test.ts'),
  'utf8',
);
const ownDecls = (
  ownSource.match(/^\s*(?:it|test)(?:\.each)?\s*\(/gm) ?? []
).length;

/** So may-doc trong inventory: dong `| \`key\` | 123 |`. */
function inventoryCount(key: string): number {
  const match = inventory.match(
    new RegExp(`\\|\\s*\`${key}\`\\s*\\|\\s*(\\d+)\\s*\\|`),
  );
  return match ? Number(match[1]) : -1;
}

const PROMOTED_AFTER_421 = [
  'X-02', 'A183', 'A014', 'X-07', 'A346', 'A401', 'A499',
  'A163', 'A449', 'X-15', 'X-06', 'A021', 'A153', 'A154',
  'A155', 'A157', 'X-03', 'A020', 'A211', 'X-16', 'A111',
  'A113', 'A407', 'A081', 'A114', 'A115', 'A436', 'A442',
  'A296', 'A426', 'A404', 'A403', 'X-26', 'X-23', 'X-22',
  'X-04', 'X-09', 'X-36', 'X-21',
];

describe('dot2996 recount + inventory counts vong 172', () => {
  it('so hoc recount: 538 hang goc, 460/461 muc, chi X-34', () => {
    expect(421 + 96 + 21).toBe(538);
    expect(16 + 4 + 1).toBe(21);
    expect(56 + 21).toBe(77);
    expect(460 + 1 + 77).toBe(538);
    expect(538 - 77).toBe(461);
    expect(doc).toContain('538 = 421 + 96 + 21');
    expect(doc).toContain('538 = 460 + 1 + 77');
    expect(doc).toContain('538 - 77 = 461');
    expect(doc).toContain('460/461 mục');
    expect(doc).toContain('vòng 172');
    expect(doc).toContain('Chỉ X-34 còn PARTIAL');
    expect(doc).toContain('chưa chốt 461/461');
    expect(doc).toContain('Worker KHÔNG xóa MVC');
  });

  it('39 promote sau moc 421/96 khop ca hai phia', () => {
    expect(PROMOTED_AFTER_421).toHaveLength(39);
    expect(new Set(PROMOTED_AFTER_421).size).toBe(39);
    expect(421 + PROMOTED_AFTER_421.length).toBe(460);
    expect(39 + 56 + 1).toBe(96);
    expect(doc).toContain('421 + 39 = 460');
    expect(doc).toContain('96 = 39 + 56 + 1');
    for (const id of PROMOTED_AFTER_421) {
      expect(doc).toContain(id);
    }
    expect(PROMOTED_AFTER_421).not.toContain('X-34');
  });

  it('counts base 746/494/4897 ghi trong doc + inventory', () => {
    expect(doc).toContain('3211aeb54');
    expect(doc).toContain('| `unit-files` | 746 | 747 |');
    expect(doc).toContain('| `family-review-parity` | 494 | 495 |');
    expect(doc).toContain('| `unit-test-decls` | 4897 | 4902 |');
    // Inventory doc: khong thap hon base (parent fix sau merge
    // chi tang), khong cao hon filesystem that.
    expect(inventoryCount('unit-files')).toBeGreaterThanOrEqual(746);
    expect(inventoryCount('unit-files')).toBeLessThanOrEqual(
      unitFiles.length,
    );
    expect(
      inventoryCount('family-review-parity'),
    ).toBeGreaterThanOrEqual(494);
    expect(inventoryCount('family-review-parity')).toBeLessThanOrEqual(
      familyFiles.length,
    );
    expect(inventoryCount('unit-test-decls')).toBeGreaterThanOrEqual(
      4897,
    );
    expect(inventoryCount('unit-test-decls')).toBeLessThanOrEqual(decls);
  });

  it('filesystem that khong thap hon san base + test nay', () => {
    expect(ownDecls).toBe(5);
    expect(unitFiles).toContain(
      'dot2996-basehosp-review172-matrix-counts.test.ts',
    );
    expect(familyFiles).toContain(
      'dot2996-basehosp-review172-matrix-counts.test.ts',
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(746 + 1);
    expect(familyFiles.length).toBeGreaterThanOrEqual(494 + 1);
    expect(decls).toBeGreaterThanOrEqual(4897 + ownDecls);
  });

  it('cleanup 6 wt da merge, giu 2987/2988, quy trinh 6 buoc', () => {
    for (const wt of [
      'wt-2983', 'wt-2984', 'wt-2985',
      'wt-2986', 'wt-2989', 'wt-2990',
    ]) {
      expect(doc).toContain(wt);
    }
    expect(doc).toContain('wt-2987');
    expect(doc).toContain('wt-2988');
    expect(doc).toContain('giữ\n  nguyên');
    expect(doc).toContain('unlink');
    expect(doc).toContain('KHÔNG `--force`/`-D`');
    for (const step of [
      'Planning',
      'Review',
      'Development',
      'Testing',
      'Publishing',
    ]) {
      expect(doc).toContain(step);
    }
    expect(doc).toContain('senior tự approve');
    expect(doc).toContain('HO71');
  });
});
