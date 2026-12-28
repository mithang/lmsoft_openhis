import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3005 review173 slice6 recount ma tran 460/461 muc (chi
 * X-34 PARTIAL, vong 173, delta 0) + khoa inventory counts base
 * 56b6f4ed8: unit 752 / family-review-parity 500 / decls 4937.
 * Quy trinh 6 buoc: Planning (recount hang goc 538 = 421/96/21
 * + 39 promote; dem lai filesystem base) -> Review (senior tu
 * approve: chi docs/dot3005-*.md + test nay + counts trong
 * test-deploy-matrix gom chinh test nay de dot2548 targeted
 * PASS; khoa san base+chinh test nay thay vi tong cung de
 * khong vo khi slice song song them test, parent fix counts
 * sau merge) -> Development (doc dot3005 + test nay, 5 decl)
 * -> Testing (targeted vitest dot3005 + dot2548 + eslint) ->
 * Review (recount/counts doi chieu base) -> Publishing
 * (commit local cho parent; khong merge/push/xoa MVC/deploy/
 * login/build, khong dung mobile/nginx/dry-run/evaluator/
 * freeze/launcher/Shell, HO71 khong dung).
 */

const appRoot = join(__dirname, '..', '..');
const doc = readFileSync(
  join(appRoot, 'docs', 'dot3005-matrix-recount-r173.md'),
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
  join(unitDir, 'dot3005-basehosp-review173-matrix-recount.test.ts'),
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

describe('dot3005 recount + inventory counts vong 173', () => {
  it('so hoc recount: 538 hang goc, 460/461 muc, chi X-34', () => {
    expect(502 + 36).toBe(538);
    expect(421 + 96 + 21).toBe(538);
    expect(16 + 4 + 1).toBe(21);
    expect(56 + 21).toBe(77);
    expect(460 + 1 + 77).toBe(538);
    expect(538 - 77).toBe(461);
    expect(doc).toContain('538 = 421 + 96 + 21');
    expect(doc).toContain('538 = 460 + 1 + 77');
    expect(doc).toContain('538 - 77 = 461');
    expect(doc).toContain('460/461 mục');
    expect(doc).toContain('vòng 173');
    expect(doc).toContain('Chỉ X-34 còn PARTIAL');
    expect(doc).toContain('chốt 461/461');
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

  it('counts base 752/500/4937 ghi trong doc + inventory', () => {
    expect(doc).toContain('56b6f4ed8');
    expect(doc).toContain('| `unit-files` | 752 | 753 |');
    expect(doc).toContain('| `family-review-parity` | 500 | 501 |');
    expect(doc).toContain('| `unit-test-decls` | 4937 | 4942 |');
    // Inventory doc: khong thap hon base (parent fix sau merge
    // chi tang), khong cao hon filesystem that.
    expect(inventoryCount('unit-files')).toBeGreaterThanOrEqual(752);
    expect(inventoryCount('unit-files')).toBeLessThanOrEqual(
      unitFiles.length,
    );
    expect(
      inventoryCount('family-review-parity'),
    ).toBeGreaterThanOrEqual(500);
    expect(inventoryCount('family-review-parity')).toBeLessThanOrEqual(
      familyFiles.length,
    );
    expect(inventoryCount('unit-test-decls')).toBeGreaterThanOrEqual(
      4937,
    );
    expect(inventoryCount('unit-test-decls')).toBeLessThanOrEqual(decls);
  });

  it('filesystem that khong thap hon san base + test nay', () => {
    expect(ownDecls).toBe(5);
    expect(unitFiles).toContain(
      'dot3005-basehosp-review173-matrix-recount.test.ts',
    );
    expect(familyFiles).toContain(
      'dot3005-basehosp-review173-matrix-recount.test.ts',
    );
    expect(unitFiles.length).toBeGreaterThanOrEqual(752 + 1);
    expect(familyFiles.length).toBeGreaterThanOrEqual(500 + 1);
    expect(decls).toBeGreaterThanOrEqual(4937 + ownDecls);
  });

  it('pham vi slice + quy trinh 6 buoc senior tu approve', () => {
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
    expect(doc).toContain('không merge/push/deploy/login/build');
    expect(doc).toContain('delta 0 mục');
  });
});
