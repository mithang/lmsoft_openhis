import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2990 review171 slice6b X-34 gate recount, base 512edaccb,
 * ma tran 460/461 muc chi con X-34 PARTIAL, vong 171, delta 0
 * muc. Respawn dot-2988 blocked execution-risk (wt-2988 giu
 * nguyen). Quy trinh 6 buoc: Planning (recount tu moc 421/96
 * + 39 promote, gate list report slice6 r171 doi chieu pack
 * Pha 0-6/S1-S12) -> Review (senior tu approve: chi docs/test
 * moi dot2990, khong sua dry-run/inventory/pack/Consult/
 * UALogin/SSO, khong khoa counts bien dong slice khac) ->
 * Development (doc dot2990 + test nay) -> Testing (targeted
 * vitest + eslint) -> Review (recount/gate khop base) ->
 * Publishing (commit local cho parent; khong merge/push/xoa
 * MVC/deploy/login, HO71 khong dung). X-34 giu PARTIAL.
 */

const appRoot = join(__dirname, '..', '..');
const doc = readFileSync(
  join(appRoot, 'docs', 'dot2990-x34-gate-recount-r171.md'),
  'utf8',
);

const PROMOTED_AFTER_421 = [
  'X-02', 'A183', 'A014', 'X-07', 'A346', 'A401', 'A499',
  'A163', 'A449', 'X-15', 'X-06', 'A021', 'A153', 'A154',
  'A155', 'A157', 'X-03', 'A020', 'A211', 'X-16', 'A111',
  'A113', 'A407', 'A081', 'A114', 'A115', 'A436', 'A442',
  'A296', 'A426', 'A404', 'A403', 'X-26', 'X-23', 'X-22',
  'X-04', 'X-09', 'X-36', 'X-21',
];

describe('dot2990 X-34 gate recount vong 171', () => {
  it('so hoc recount: 538 = 460 + 1 X-34 + 77 signed-off', () => {
    expect(460 + 1 + 77).toBe(538);
    expect(538 - 77).toBe(461);
    expect(56 + 21).toBe(77);
    expect(doc).toContain('538 = 460 + 1 + 77');
    expect(doc).toContain('538 - 77 = 461');
    expect(doc).toContain('460/461 mục');
    expect(doc).toContain('vòng 171');
    expect(doc).toContain('Chỉ X-34 còn PARTIAL');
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
    // X-34 khong nam trong danh sach promote.
    expect(PROMOTED_AFTER_421).not.toContain('X-34');
  });

  it('gate list du GATE-1..GATE-7, khong thieu/khong thua', () => {
    const gates = [...doc.matchAll(/^- GATE-(\d) /gm)].map((m) =>
      Number(m[1]),
    );
    expect(gates).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(doc).toContain('legacyUaLoginWired=1');
    expect(doc).toContain('ENOENT=0');
    expect(doc).toContain('ZZFAKE=0');
    expect(doc).toContain('rollback SQL');
  });

  it('logic gate khong vong tron, worker khong xoa/promote', () => {
    expect(doc).toContain('Kích hoạt ở 460/461 mục');
    expect(doc).toContain('verify hậu-xóa PASS mới');
    expect(doc).toContain('không chốt 461/461');
    expect(doc).toContain('worker KHÔNG xóa MVC');
    expect(doc).toContain('không tự promote X-34');
    expect(doc).not.toContain('461/461 mục**');
  });

  it('quy trinh 6 buoc + pham vi disjoint ghi ro', () => {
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
    expect(doc).toContain('512edaccb');
    expect(doc).toContain('HO71');
  });
});
