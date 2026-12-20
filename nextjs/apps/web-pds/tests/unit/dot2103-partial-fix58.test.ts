import { describe, expect, it } from 'vitest';
import { jxCounts } from '@/lib/medicine-jx-filter';

/**
 * dot-2103 (verify98 partial-fix58): residual verify97 — bản sao
 * medicine-jx-filter ở web-pds chưa có mẫu dot-2102 (base-hosp/
 * base-web): Number() trần sắp mã jx '0x10' như 16, '1e2' như 100,
 * '+5'/'5.0' như 5 trong dropdown dạng bào chế. Chỉ mã nguyên thập
 * phân thuần mới so số (BigInt), còn lại locale.
 */
describe('dot2103 jx sort canonical int (web-pds)', () => {
  it('mã nguyên thật sắp theo giá trị số, không theo chuỗi', () => {
    const rows = [{ jx: '26' }, { jx: '3' }, { jx: '100' }, { jx: '-2' }];
    expect(jxCounts(rows).map((r) => r.jx)).toEqual(['-2', '3', '26', '100']);
  });

  it('hex/khoa học/+5/5.0 không sắp như số thập phân tương đương', () => {
    // Number() cũ: '0x10'=16 đứng trước '20', '1e2'=100 đứng sau '20'
    // nhưng trước '200'... nay cả hai là mã chuỗi, locale quyết định:
    // '0x10' < '1e2' < '20' theo localeCompare mặc định.
    const rows = [{ jx: '20' }, { jx: '1e2' }, { jx: '0x10' }];
    expect(jxCounts(rows).map((r) => r.jx)).toEqual(['0x10', '1e2', '20']);
    // '+5'/'5.0' không chen vào giữa 4 và 6 như số 5.
    const rows2 = [{ jx: '6' }, { jx: '5.0' }, { jx: '+5' }, { jx: '4' }];
    const order = jxCounts(rows2).map((r) => r.jx);
    expect(order.indexOf('4')).toBeLessThan(order.indexOf('6'));
    expect(order).not.toEqual(['4', '+5', '5.0', '6']);
    expect(order).not.toEqual(['4', '5.0', '+5', '6']);
  });

  it('mã nguyên dài hơn safe-integer vẫn so đúng bằng BigInt, đệm 0 tie-break locale', () => {
    const rows = [{ jx: '9007199254740993' }, { jx: '9007199254740992' }, { jx: '007' }, { jx: '7' }];
    expect(jxCounts(rows).map((r) => r.jx)).toEqual([
      '007',
      '7',
      '9007199254740992',
      '9007199254740993',
    ]);
  });
});
