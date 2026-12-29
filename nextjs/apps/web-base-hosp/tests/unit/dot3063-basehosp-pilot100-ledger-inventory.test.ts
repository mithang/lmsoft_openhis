import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-3063 sổ pilot 100 vòng: khóa trạng thái thật, không nâng khống
// targeted/retest thành live PASS, ma trận 461 + counts inventory.
// dot-3089: ma trận 461/461 mục hậu-xóa (X-34 PASS, 0 PARTIAL).
// dot-3096: sổ cuối 97 PASS + 1 PASS* (11) + 2 FAIL (61/100)
// sau retest live 91 PASS 36/36 (BUILD_ID bYWEwBqWt50JjyM_5Bgw6);
// 61/100 chờ retest live sau fix dot-3090; chưa đạt 100/100.
const tracker = readFileSync(join(process.cwd(), 'docs/pilot100-tracker.md'), 'utf8');

describe('dot3063 pilot100 ledger trạng thái thật', () => {
  it('vòng 1-50 live kèm FAIL/residual ghi rõ từng vòng', () => {
    expect(tracker).toContain('Vòng 1–25: 24 PASS');
    expect(tracker).toContain('lượt đầu 21 PASS / 4 FAIL, 144/151 checks');
    expect(tracker).toContain('dải này nay **25 PASS / 0 FAIL**');
    expect(tracker).toContain('xt_mldz');
  });
  it('vòng 51-75 đã chạy live 24 PASS / 1 FAIL', () => {
    expect(tracker).toContain('Vòng 51–75: **24 PASS / 1 FAIL, 149/150 checks**');
  });
  it('vòng 84/91/95 PASS retest; 61/100 FAIL còn lại ghi rõ nguyên nhân', () => {
    expect(tracker).toContain('Hai vòng FAIL còn lại, nguyên nhân nói thẳng');
    expect(tracker).toContain('Sett.API đang tắt (shed)');
    expect(tracker).toContain('đã đóng thật ở retest');
    expect(tracker).toContain('PASS 36/36');
    expect(tracker).toContain('chờ retest live sau fix dot-3090');
    expect(tracker).toContain('không tuyên bố PASS trước live retest');
    expect(tracker).toContain('Câu nói trung thực khi demo/giới thiệu sản phẩm');
  });
  it('tổng thật cuối 97 PASS + 1 PASS* + 2 FAIL + 0 chưa live', () => {
    expect(tracker).toContain('97/100 vòng live PASS');
    expect(tracker).toContain('2 vòng FAIL** (61, 100)');
    expect(tracker).toContain('chưa đạt 100/100');
  });
  it('ma trận 461/461 mục, X-34 PASS hậu-xóa, không tự promote', () => {
    expect(tracker).toContain('461/461 mục');
    expect(tracker).toContain('461 PASS / 0 PARTIAL');
    expect(tracker).toContain('X-34 PASS hậu-xóa');
    expect(tracker).not.toContain('460/461 mục');
  });
  it('counts inventory tại base khớp kiểm kê thật', () => {
    expect(tracker).toContain('69');
    expect(tracker).toContain('41 tuyến BFF, 271 action');
    expect(tracker).toContain('170 đọc + 101 ghi, 53');
    expect(tracker).toContain('61 href menu');
  });
});
