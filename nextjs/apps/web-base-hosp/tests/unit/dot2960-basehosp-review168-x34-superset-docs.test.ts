import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2960 review168 slice1 X-34: hop nhat superset docs.
 * Ma tran 460/461 muc, con 1 PARTIAL X-34, vong 168, delta 0.
 * Quy trinh 6 buoc: Planning (doi chieu doc hien tai voi 3
 * commit goc r167 dot-2954/2955/2956 tai 839c75502; union
 * theirs khi merge r167 giu muc dot-2958 nhung nuot 3 muc
 * DELETE/REPOINT+DB/KEEP) -> Review (senior tu approve: khoi
 * phuc nguyen van 3 muc goc dung thu tu, khong ha chuan test
 * dot2954/2955/2956, khong xoa MVC; phan script dry-run
 * superset la slice rieng, parent union ca docs lan script
 * roi moi phan 3 test PASS) -> Development (docs inventory
 * superset + test nay) -> Testing (targeted vitest
 * dot2954+dot2955+dot2956+dot2960, eslint file sua) -> Review
 * (marker/entry doi chieu tung assert docs-side cua 3 test)
 * -> Publishing (commit local cho parent; khong merge/push/
 * xoa MVC/login/build nang, HO71 khong dung, 7 API tat giu
 * nguyen, khong Shell.tsx). X-34 giu PARTIAL, khong tu
 * promote. File nay co y khong chua literal ten cay goc/cam
 * hai cham de khong tu tang freeze count 152.
 */

const appRoot = join(__dirname, '..', '..');
const doc = readFileSync(
  join(appRoot, 'docs', 'x34-deletion-inventory.md'),
  'utf8',
);

function section(from: string, to: string): string {
  const start = doc.indexOf(from);
  const end = doc.indexOf(to, start);
  expect(start, from).toBeGreaterThanOrEqual(0);
  expect(end, to).toBeGreaterThan(start);
  return doc.slice(start, end);
}

describe('dot2960 X-34 superset docs r168', () => {
  it('header superset + thu tu 2960 -> 2954 -> 2955 -> 2956 -> 2958', () => {
    expect(doc).toContain(
      'verify r167 superset dot-2954/2955/2956/2958, hợp nhất r168 dot-2960',
    );
    expect(doc).toContain('`--keep`');
    const order = [
      '## Hợp nhất superset r168 (dot-2960)',
      'từng entry DELETE (dot-2954)',
      'REPOINT + DB từng entry (dot-2955)',
      'KEEP/FREEZE từng entry + API build/run proof (dot-2956)',
      'dry-run an toàn + guard allowlist (dot-2958)',
      '## Blocker còn nguyên',
    ].map((marker) => doc.indexOf(marker));
    expect(order.every((pos) => pos >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(doc).toContain('460/461 mục, còn 1 PARTIAL X-34, vòng');
    expect(doc).toContain('delta 0 mục');
    expect(doc).toContain('KHÔNG xóa gì');
    expect(doc).toContain('không tự promote');
  });

  it('muc DELETE dot-2954: du 8 entry + size/count/risk marker', () => {
    const sec = section('từng entry DELETE (dot-2954)', '(dot-2955)');
    expect(sec).toContain('Verify r167 tại `839c75502`');
    expect(sec).toContain('460/461');
    expect(sec).toContain('2.218.834');
    expect(sec).toContain('23 apps');
    expect(sec).toContain('deleteTargetsApiNextRefs=0');
    for (let n = 1; n <= 8; n += 1) {
      expect(sec, `DELETE row ${n}`).toContain(`| ${n} |`);
    }
  });

  it('muc REPOINT+DB dot-2955: du 15 entry + thu tu/rollback/kiem chung', () => {
    const sec = section('REPOINT + DB từng entry (dot-2955)', '(dot-2956)');
    expect(sec).toContain('Verify r167 tại `839c75502`');
    expect(sec).toContain('460/461');
    expect(sec).toContain('giá trị DB thật chưa SELECT');
    expect(sec).toContain('DB-KEEP');
    for (const id of [
      'R1', 'R2', 'R3', 'R4', 'D1', 'D2', 'D3',
      'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'A1',
    ]) {
      expect(sec, id).toContain(`| ${id} |`);
    }
    expect(sec).toContain('Thứ tự parent thực thi');
    expect(sec).toContain('Rollback toàn cục');
    expect(sec).toContain('Kiểm chứng hậu-xóa');
  });

  it('muc KEEP/FREEZE dot-2956: 7 KEEP + 2 FREEZE + API proof', () => {
    const sec = section(
      'KEEP/FREEZE từng entry + API build/run proof (dot-2956)',
      '(dot-2958)',
    );
    expect(sec).toContain('Verify r167 tại `839c75502`');
    expect(sec).toContain('460/461');
    expect(sec).toContain('KEEP/FREEZE từng entry');
    expect(sec).toContain('API build/run proof');
    expect(sec.match(/\| KEEP /g)).toHaveLength(7);
    expect(sec.match(/\| FREEZE /g)).toHaveLength(2);
    expect(sec).toContain('API_PROOF_PLAN');
    expect(sec).toContain('15333');
    expect(sec).toContain('404');
  });
});
