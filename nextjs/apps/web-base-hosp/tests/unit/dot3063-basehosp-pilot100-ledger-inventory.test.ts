import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-3063 sổ pilot 100 vòng: khóa trạng thái thật, không nâng khống
// targeted/retest thành live PASS, ma trận 461 + counts inventory.
// dot-3089: ma trận 461/461 mục hậu-xóa (X-34 PASS, 0 PARTIAL);
// kỳ vọng pilot khớp sổ tại base d740adf00 (51–75 đã live).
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
  it('vòng 51-75 đã chạy live 24 PASS / 1 FAIL', () => {
    expect(tracker).toContain('Vòng 51–75: **24 PASS / 1 FAIL, 149/150 checks**');
  });
  it('vòng 84/91/95/100 FAIL chờ retest live, vòng 98 live PASS', () => {
    expect(tracker).toContain('Vòng 84, 91, 95, 100: FAIL, CHỜ RETEST live');
  });
  it('tổng thật tại base 90 PASS + 1 PASS* + 9 FAIL + 0 chưa live', () => {
    expect(tracker).toContain('90/100 vòng live PASS');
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
