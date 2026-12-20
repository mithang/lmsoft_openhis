import { describe, expect, it } from 'vitest';
import { scalarNumber } from '@/lib/code-match';

// dot-2091 partial-fix46: scalarNumber (Score/qxs echo ChamDiem/
// HangMuc) qua Number() trần nhận "0x10"->16/"1e2"->100/"+5"/".5"/
// "5." thành điểm giả gửi lưu; chỉ thập phân thuần mới nhận.
describe('dot-2091 mrqc scalarNumber guard', () => {
  it('hex/scientific/+dấu/thiếu phần nguyên-phần lẻ -> null', () => {
    for (const bad of ['0x10', '1e2', '+5', '.5', '5.', '0b101', '1,5', ' 0x10 ']) {
      expect(scalarNumber(bad)).toBeNull();
    }
  });

  it('thập phân thuần + số JSON hữu hạn giữ nguyên semantics dot-2053', () => {
    expect(scalarNumber(' 3 ')).toBe(3);
    expect(scalarNumber('0')).toBe(0);
    expect(scalarNumber('2.5')).toBe(2.5);
    expect(scalarNumber('-1.5')).toBe(-1.5);
    expect(scalarNumber(2.5)).toBe(2.5);
    for (const v of [{}, [2], true, 'abc', '', Infinity, null]) {
      expect(scalarNumber(v)).toBeNull();
    }
  });
});
