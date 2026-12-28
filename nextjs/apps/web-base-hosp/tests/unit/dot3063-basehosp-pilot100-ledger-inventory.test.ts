import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-3063 sổ pilot 100 vòng: khóa trạng thái thật, không nâng khống
// targeted/retest thành live PASS, ma trận 461 + counts inventory.
// dot-3071 cập nhật kỳ vọng theo sổ từng vòng tại base c9fbb3b0c
// (76–100 đã chạy live, 51–75 vẫn chưa live).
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
  it('vòng 51-75 targeted + preflight, chưa chạy live', () => {
    expect(tracker).toContain('Vòng 51–75: **CHƯA CHẠY LIVE**');
    expect(tracker).toContain('targeted PASS 25/25');
  });
  it('vòng 84/91/95/100 FAIL chờ retest live, vòng 98 live PASS', () => {
    expect(tracker).toContain('Vòng 84, 91, 95, 100: FAIL, CHỜ RETEST live');
  });
  it('tổng thật 66 PASS + 1 PASS* + 8 FAIL + 25 chưa live', () => {
    expect(tracker).toContain('66/100 vòng live PASS');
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
