import { describe, expect, it } from 'vitest';
import { scalarEntries } from '@/lib/emr-ui-helpers';

/**
 * dot-2071: scalarEntries String(v) còn sót Infinity/NaN thành
 * 'Infinity'/'NaN' trong cặp trường form sửa, lệch scalarFormText
 * dot-2063 (ô sửa khởi tạo đã thành ''). Nay số không hữu hạn
 * thành '' như thiếu; bool giữ 'true'/'false' (checkbox gốc EMR
 * dot-1446), chuỗi nguyên văn, số hữu hạn, null '' giữ nguyên;
 * object/mảng vẫn bị loại khỏi entries.
 */
describe('dot-2071 EMR scalarEntries số không hữu hạn thành rỗng', () => {
  it('Infinity/NaN -> rỗng, giá trị thật giữ nguyên', () => {
    expect(
      scalarEntries({
        a: Infinity,
        b: NaN,
        c: -Infinity,
        d: true,
        e: false,
        f: ' 001 ',
        g: 2.5,
        h: null,
        i: { x: 1 },
        j: [1],
        k: 0,
      }),
    ).toEqual([
      ['a', ''],
      ['b', ''],
      ['c', ''],
      ['d', 'true'],
      ['e', 'false'],
      ['f', ' 001 '],
      ['g', '2.5'],
      ['h', ''],
      ['k', '0'],
    ]);
  });
});
