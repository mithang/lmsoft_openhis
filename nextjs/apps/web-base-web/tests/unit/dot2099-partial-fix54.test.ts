import { describe, expect, it } from 'vitest';
import { parseCheckedCodeOptions } from '@/lib/code-selector';
import { normalizeVisitNum } from '@/lib/visit-num';

/** dot-2099 partial-fix54: checkstate hex/mảng/lẻ thành đã-liên-hệ giả; visit num hex thành số khám giả. */
describe('dot-2099 base-web checkstate + visit-num guard', () => {
  it('chỉ đếm nguyên dương/bool true là checked', () => {
    const opts = parseCheckedCodeOptions([
      { value: 'A', text: 'A', checkstate: '0x1' },
      { value: 'B', text: 'B', checkstate: [1] },
      { value: 'C', text: 'C', checkstate: 0.5 },
      { value: 'D', text: 'D', checkstate: '1.0' },
      { value: 'E', text: 'E', checkstate: 2 },
      { value: 'F', text: 'F', checkstate: ' 1 ' },
      { value: 'G', text: 'G', checked: true },
      { value: 'H', text: 'H', checkstate: 0 },
    ], { valueFields: ['value'], labelFields: ['text'] });
    expect(opts.map((o) => [o.value, o.checked])).toEqual([
      ['A', false], ['B', false], ['C', false], ['D', false],
      ['E', true], ['F', true], ['G', true], ['H', false],
    ]);
  });
  it('visit num chuỗi hex/khoa học/chuỗi số -> lỗi rõ (dot-3366 fail-closed), số nguyên/null giữ', () => {
    // dot-3417: dot-3366 thay luật nén thành 0 của dot-2099 — num gốc
    // int|null, lệch spec ném lỗi tiếng Việt thay vì số khám giả.
    for (const bad of ['0x10', '1e2', '12', ' 3 ']) {
      expect(
        () => normalizeVisitNum({ OutpatientList: [{ num: bad }], InpatientList: [] }),
        bad,
      ).toThrowError('Dữ liệu số lượng khám trả về không đúng định dạng');
    }
    const d = normalizeVisitNum({
      OutpatientList: [{ num: 0 }, { num: null }, { num: 12 }, { num: 7 }],
      InpatientList: [{ num: 3 }],
    });
    expect(d.months.slice(0, 4).map((m) => m.outpatient)).toEqual([0, 0, 12, 7]);
    expect(d.inpatientTotal).toBe(3);
  });
});
