import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { itemsTypeNodesFromData } from '@/components/ItemsDataByType';
import { dedupeDropdownOptions } from '@/lib/dropdown-options';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2059 (verify55): scalar identity còn sót base-hosp — object/mảng/bool
// không thành '[object Object]'/'true' làm ItemId/mã chi tiết/option gửi đi.
describe('dot-2059 partial fix20 base-hosp', () => {
  it('cây loại từ điển: nút id/text rác bị bỏ, code/parentId rác thành rỗng', () => {
    const nodes = itemsTypeNodesFromData([
      { id: ' a ', text: ' Nhóm A ', value: ' A1 ', parentId: ' 0 ' },
      { id: { x: 1 }, text: 'Nhóm B', value: 'B1', parentId: '' },
      { id: ['c'], text: 'Nhóm C', value: 'C1', parentId: '' },
      { id: 'd', text: true, value: 'D1', parentId: '' },
      { id: 'e', text: 'Nhóm E', value: { y: 2 }, parentId: ['a'] },
      { id: 7, text: 'Nhóm G', value: 8, parentId: 0 },
      null,
      'rác',
    ]);
    expect(nodes).toEqual([
      { id: 'a', text: 'Nhóm A', code: 'A1', parentId: '0' },
      { id: 'e', text: 'Nhóm E', code: '', parentId: '' },
      { id: '7', text: 'Nhóm G', code: '8', parentId: '0' },
    ]);
  });
  it('dropdown: value/nhãn rác không thành option, nhãn rác lùi value', () => {
    expect(
      dedupeDropdownOptions([
        { value: ' 04 ', label: ' Phi kiem tra ' },
        { value: { x: 1 }, label: 'Object' },
        { value: ['05'], label: 'Mảng' },
        { value: true, label: 'Bool' },
        { value: Infinity, label: 'Vô hạn' },
        { value: '06', label: { y: 2 } },
        { value: 7, label: 8 },
        { value: '04', label: 'Trùng' },
      ]),
    ).toEqual([
      { value: '04', label: 'Phi kiem tra' },
      { value: '06', label: '06' },
      { value: '7', label: '8' },
    ]);
  });
  it('href chi tiết + chức vụ dùng identityText, không String(row/selected)', () => {
    expect(read('src/components/ChargeItemSearch.tsx')).toContain('identityText(row.sfxmCode)');
    expect(read('src/components/ChargeItemSearch.tsx')).not.toContain('${row.dllx}');
    expect(read('src/components/MedicineSearch.tsx')).toContain('identityText(row.ypCode)');
    expect(read('src/components/SupplierSearch.tsx')).toContain('identityText(row.gysCode)');
    expect(read('src/components/ChucVuClient.tsx')).toContain('identityText(selected.dutyCode)');
    for (const f of ['ChargeItemSearch', 'MedicineSearch', 'SupplierSearch', 'ChucVuClient']) {
      expect(read(`src/components/${f}.tsx`)).not.toMatch(/String\((row|selected)\./);
    }
  });
});
