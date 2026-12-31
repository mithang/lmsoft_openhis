import { describe, expect, it } from 'vitest';
import { parseParentTree, parentDisplayLabel } from '@/lib/parent-tree';
import { parseItemsTypeTree } from '@/lib/items-type-tree';
import { flagLabel, labelFromMap, languageTypeLabel, DLLB_LABELS } from '@/lib/code-labels';
import { buildCodeNameMap, lookupLabel } from '@/lib/code-lookups';
import { catalogCellText } from '@/lib/catalog-cell-text';
// dot-2052 partial-fix16: clean/codeText/catalog không hiện/gửi
// '[object Object]'/'true'/'Infinity' làm id/mã/nhãn.
// Vòng 52 S1: cây lựa chọn đã fail-closed từ vòng 51 S1
// (parseTreeNodeRows) nên node id/tên/value sai kiểu ném lỗi rõ
// thay vì fail-soft bỏ node/lùi dự phòng như khẳng định cũ;
// helper hiển thị parentDisplayLabel vẫn lùi '—' theo thiết kế.
describe('dot-2052 Base Web clean guard', () => {
  it('cây cha/loại: node id/tên/value object, bool, Infinity fail-closed', () => {
    const err = 'Dữ liệu cây lựa chọn không hợp lệ';
    for (const badRow of [{ id: { a: 1 }, text: 'X' }, { id: ' A ', text: { b: 2 } }, { id: true, text: 'Y' }]) {
      expect(() => parseParentTree([badRow])).toThrow(err);
    }
    // Node hợp lệ id có khoảng trắng vẫn trim, tên rỗng lùi nhãn.
    expect(parseParentTree([{ id: ' A ', text: '' }]))
      .toEqual([{ value: 'A', label: 'Chưa đặt tên', name: 'Chưa đặt tên', parentId: '', depth: 0 }]);
    expect(parentDisplayLabel([], { a: 1 })).toBe('—');
    expect(() => parseItemsTypeTree([{ id: '1', text: 'Tên', value: { c: 1 } }])).toThrow(err);
    expect(() => parseItemsTypeTree([{ id: Infinity, text: 'X' }])).toThrow(err);
  });
  it('code-labels/lookups object -> —, bool cờ giữ', () => {
    expect(labelFromMap({ a: 1 }, DLLB_LABELS)).toBe('—');
    expect(labelFromMap(Infinity, DLLB_LABELS)).toBe('—');
    expect(labelFromMap(' 1 ', DLLB_LABELS)).toBe('Thuốc');
    expect(languageTypeLabel([])).toBe('Mặc định');
    expect(flagLabel(true, 'Không', 'Có')).toBe('Có');
    expect(flagLabel({ a: 1 }, 'Không', 'Có')).toBe('—');
    const m = buildCodeNameMap([{ code: { a: 1 }, Code: 'A', name: true, Name: 'Tên A' }], ['code', 'Code'], ['name', 'Name']);
    expect([...m]).toEqual([['A', 'Tên A']]);
    expect(lookupLabel({ a: 1 }, m)).toBe('—');
    expect(lookupLabel(' A ', m)).toBe('Tên A (A)');
  });
  it('catalog keys/count/valueLabels guard', () => {
    expect(catalogCellText([{ code: { a: 1 }, name: 'Tên' }, true, Infinity, ' B '], 'keys')).toBe('Tên, B');
    expect(catalogCellText(true, 'count')).toBe('—');
    expect(catalogCellText(Infinity, 'keys')).toBe('—');
    expect(catalogCellText({ a: 1 }, 'keys', { '[object Object]': 'Sai' })).toBe('a');
    expect(catalogCellText(' 1 ', undefined, { '1': 'Đang dùng' })).toBe('Đang dùng');
  });
});
