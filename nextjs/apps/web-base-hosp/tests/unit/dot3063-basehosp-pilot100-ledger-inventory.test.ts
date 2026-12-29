import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-3063 sổ pilot 100 vòng: khóa trạng thái thật, không nâng khống
// targeted/retest thành live PASS, ma trận 461 + counts inventory.
// dot-3089: ma trận 461/461 mục hậu-xóa (X-34 PASS, 0 PARTIAL).
// dot-3105: sổ cuối 99 PASS + 1 PASS* (11) + 0 FAIL sau retest
// live final3 vòng 61 PASS 8/8, 100 PASS 68/68 (BUILD_ID
// VAXGZmkMb_aQBUBOjlYV2); chưa đạt 100/100 dữ liệu thật.
const tracker = readFileSync(join(process.cwd(), 'docs/pilot100-tracker.md'), 'utf8');

describe('dot3063 pilot100 ledger trạng thái thật', () => {
  it('vòng 1-50 live kèm FAIL/residual ghi rõ từng vòng', () => {
    expect(tracker).toContain('Vòng 1–25: 24 PASS');
    expect(tracker).toContain('lượt đầu 21 PASS / 4 FAIL, 144/151 checks');
    expect(tracker).toContain('dải này nay **25 PASS / 0 FAIL**');
    expect(tracker).toContain('xt_mldz');
  });
  it('vòng 51-75 lượt đầu 24/1, cuối 25 PASS / 0 FAIL sau retest 61', () => {
    expect(tracker).toContain('24 PASS / 1 FAIL, 149/150 checks');
    expect(tracker).toContain('dải này nay **25 PASS / 0 FAIL**');
  });
  it('vòng 84/91/95/61/100 PASS retest live ghi rõ bằng chứng', () => {
    expect(tracker).toContain('Hai vòng 61/100 đã đóng ở retest live final3');
    expect(tracker).toContain('Sett.API đang tắt');
    expect(tracker).toContain('PASS 36/36');
    expect(tracker).toContain('vòng 61 PASS 8/8');
    expect(tracker).toContain('vòng 100');
    expect(tracker).toContain('PASS 68/68');
    expect(tracker).toContain('không tuyên bố PASS trước live');
    expect(tracker).toContain('Câu nói trung thực khi demo/giới thiệu sản phẩm');
  });
  it('tổng thật cuối 99 PASS + 1 PASS* + 0 FAIL + 0 chưa live', () => {
    expect(tracker).toContain('99/100 vòng live PASS');
    expect(tracker).toContain('**0 vòng FAIL**');
    expect(tracker).toContain('chưa đạt 100/100 dữ liệu thật');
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
