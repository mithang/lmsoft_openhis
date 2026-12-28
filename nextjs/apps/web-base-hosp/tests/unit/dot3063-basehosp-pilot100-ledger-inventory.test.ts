import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-3063 sổ pilot 100 vòng: khóa trạng thái thật, không nâng khống
// targeted/retest thành live PASS, ma trận 461 + counts inventory.
const tracker = readFileSync(
  join(process.cwd(), 'docs/pilot100-tracker.md'),
  'utf8',
);

describe('dot3063 pilot100 ledger trạng thái thật', () => {
  it('vòng 1-50 live PASS kèm residual ghi rõ', () => {
    expect(tracker).toContain('Vòng 1–25: LIVE PASS');
    expect(tracker).toContain('Vòng 26–50: LIVE PASS*');
    expect(tracker).toContain('xt_mldz');
  });
  it('vòng 51-75 targeted, chờ live bù, chưa tính live', () => {
    expect(tracker).toContain('Vòng 51–75: TARGETED PASS 25/25');
    expect(tracker).toContain('CHỜ LIVE BÙ');
  });
  it('vòng 95/98 đã retest targeted, chờ live bù', () => {
    expect(tracker).toContain('Vòng 95, 98: ĐÃ RETEST targeted PASS');
  });
  it('dải còn lại chưa chạy, tổng 50/100 chưa đạt 100/100', () => {
    expect(tracker).toContain('Vòng 76–94, 96, 97, 99, 100: CHƯA CHẠY');
    expect(tracker).toContain('50/100 live PASS');
    expect(tracker).toContain('Chưa đạt 100/100 pilot live');
  });
  it('ma trận 460/461 mục vòng 174, X-34 PARTIAL, không tự promote', () => {
    expect(tracker).toContain('460/461 mục, vòng 174');
    expect(tracker).toContain('X-34 PARTIAL');
  });
  it('counts inventory tại base khớp kiểm kê thật', () => {
    expect(tracker).toContain('69 trang, 41 tuyến BFF, 271 action');
    expect(tracker).toContain('170 đọc + 101 ghi, 53 controller');
    expect(tracker).toContain('61 href menu');
  });
});
