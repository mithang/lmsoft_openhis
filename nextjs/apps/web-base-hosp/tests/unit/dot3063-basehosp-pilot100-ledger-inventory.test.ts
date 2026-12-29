import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-3063 sổ pilot 100 vòng: khóa trạng thái thật, không nâng khống
// targeted/retest thành live PASS, ma trận 461 + counts inventory.
// dot-3071 cập nhật kỳ vọng theo sổ từng vòng tại base c9fbb3b0c
// (76–100 đã chạy live, 51–75 vẫn chưa live).
// dot-3084 audit: 51–75 đã live 24/1, retest dot-3070 đóng 84/95,
// 26/32/37/38 sửa đã merge chờ retest — tổng 92 + 1 PASS* + 7 FAIL.
const tracker = readFileSync(
  join(process.cwd(), 'docs/pilot100-tracker.md'),
  'utf8',
);

describe('dot3063 pilot100 ledger trạng thái thật', () => {
  it('vòng 1-50 live kèm FAIL/residual ghi rõ từng vòng', () => {
    expect(tracker).toContain('Vòng 1–25: 24 PASS');
    expect(tracker).toContain('Vòng 26–50: 21 PASS / 4 FAIL');
    expect(tracker).toContain('xt_mldz');
  });
  it('vòng 51-75 đã live 24 PASS / 1 FAIL', () => {
    expect(tracker).toContain('Vòng 51–75: **24 PASS / 1 FAIL, 149/150 checks**');
    expect(tracker).toContain('Sett.API tắt');
  });
  it('vòng 84/95 PASS retest dot-3070, 26/32/37/38 chờ retest', () => {
    expect(tracker).toContain('Audit dot-3084 vòng chờ retest');
    expect(tracker).toContain('đã retest live PASS');
  });
  it('tổng thật 92 PASS + 1 PASS* + 7 FAIL + 0 chưa live', () => {
    expect(tracker).toContain('92/100 vòng live PASS');
    expect(tracker).toContain('chưa đạt 100/100');
  });
  it('ma trận 460/461 mục vòng 174, X-34 PARTIAL, không tự promote', () => {
    expect(tracker).toContain('460/461 mục, vòng 174');
    expect(tracker).toContain('X-34 PARTIAL');
  });
  it('counts inventory tại base khớp kiểm kê thật', () => {
    expect(tracker).toContain('69');
    expect(tracker).toContain('41 tuyến BFF, 271 action');
    expect(tracker).toContain('170 đọc + 101 ghi, 53');
    expect(tracker).toContain('61 href menu');
  });
});
