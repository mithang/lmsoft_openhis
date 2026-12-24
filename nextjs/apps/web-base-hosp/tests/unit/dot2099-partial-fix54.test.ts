import { describe, expect, it } from 'vitest';
import { dutySelectionFromRows, knownFlagCellLabel } from '../../src/components/BaseCrudClient';
import { normalizeVisitNum } from '@/lib/visit-num';

/** dot-2099 partial-fix54: checkstate hex/lẻ thành đã-gán giả (nhãn + selected lưu thật); visit num hex giả. */
describe('dot-2099 base-hosp checkstate + visit-num guard', () => {
  it('nhãn checkstate chỉ đếm nguyên thập phân', () => {
    expect(knownFlagCellLabel('checkstate', '0x1')).toBeUndefined();
    expect(knownFlagCellLabel('checkstate', '1e0')).toBeUndefined();
    expect(knownFlagCellLabel('checkstate', 0.5)).toBeUndefined();
    expect(knownFlagCellLabel('checkstate', 2)).toBe('Đã gán');
    expect(knownFlagCellLabel('checkstate', ' 1 ')).toBe('Đã gán');
    expect(knownFlagCellLabel('checkstate', '0')).toBe('Chưa gán');
    expect(knownFlagCellLabel('checkstate', 0)).toBe('Chưa gán');
  });
  it('duty selected không nhận checkstate hex/lẻ', () => {
    const sel = dutySelectionFromRows([
      { id: 'a', text: 'A', checkstate: '0x1' },
      { id: 'b', text: 'B', checkstate: 0.5 },
      { id: 'c', text: 'C', checkstate: 1 },
      { id: 'd', text: 'D', checkstate: '2' },
    ]);
    expect(sel.selected).toEqual(['c', 'd']);
  });
  it('visit num chuỗi (hex/khoa học/thập phân) -> throw, số nguyên giữ (dot-2458: num là int? JSON)', () => {
    for (const num of ['0x10', '12', '1e2']) {
      expect(() =>
        normalizeVisitNum({ OutpatientList: [{ num }], InpatientList: [{ num: 4 }] }),
      ).toThrow();
    }
    const d = normalizeVisitNum({ OutpatientList: [{ num: 12 }], InpatientList: [{ num: 4 }] });
    expect(d.outpatientTotal).toBe(12);
    expect(d.inpatientTotal).toBe(4);
  });
});
