import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { dictSelectOptions, liveOptionsFromRows } from '@/components/BaseCrudClient';
import { BASE_READ_ACTIONS } from '@/lib/base-actions';

/**
 * dot-2395 (review6a, A142 verify386): ProductType/GetPatientTreeSelectJson
 * PARTIAL BFF-only. Gốc HOSP.Web Areas/ProductManage ProductType/Form.cshtml:
 * ô "Cấp trên:" là <select id="parentId"> option rỗng "==Vui lòng chọn==",
 * initControl bindSelect url /ProductManage/ProductType/
 * GetPatientTreeSelectJson; controller chỉ trả loại zt="1" dạng
 * TreeSelectModel{id=Id,text=name,parentId}. HOSP.API
 * ProductType_GetPatientTreeSelectJson giữ đúng: Node(Id,name,Id,parentId)
 * từ IQueryable(zt=="1"). Trước dot-2395 trang loai-san-pham để parentId là
 * ô text tự do nhãn "Loại cha" hiện cả cột bảng (grid gốc Index không có
 * cột parentId) — nhập GUID tay, sai nghiệp vụ chọn cấp trên.
 * A147 ProductUnit/GetProductUnitSelectJson: không caller nào trong
 * HOSP.Web (form đơn vị gốc chỉ name/remark/zt); caller gốc duy nhất là
 * Herp Product/Form (minUnit/unitId bindSelect Id/name). dot-2410
 * (review vòng 14) gắn panel tra cứu nguồn select thật ở
 * don-vi-san-pham, vẫn không dựng field sản phẩm giả ở base-hosp.
 */
const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot2395 A142 parentId select cây loại sản phẩm', () => {
  it('trang loai-san-pham: parentId select GetPatientTreeSelectJson, nhãn Cấp trên, ẩn cột bảng', () => {
    const page = readApp('src/app/san-pham/loai-san-pham/page.tsx');
    expect(page).toContain(
      "{ name: 'parentId', label: 'Cấp trên', type: 'select', optionsAction: 'ProductType_GetPatientTreeSelectJson', hideInTable: true }",
    );
    expect(page).not.toContain("label: 'Loại cha'");
    expect(BASE_READ_ACTIONS['ProductType_GetPatientTreeSelectJson']).toBe('rows');
  });

  it('thứ tự form đúng gốc: parentId, name bắt buộc, remark, px, zt', () => {
    const page = readApp('src/app/san-pham/loai-san-pham/page.tsx');
    const order = ['parentId', 'name', 'remark', 'px', 'zt'].map((n) =>
      page.indexOf(`name: '${n}'`),
    );
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(page).toContain("{ name: 'name', label: 'Tên loại' , required: true}");
  });

  it('Node {id,text,parentId} -> option id/text; bỏ trùng/thiếu, trim', () => {
    expect(
      liveOptionsFromRows(
        [
          { id: 'wz-1', text: 'Vật tư y tế', parentId: null },
          { id: ' wz-2 ', text: ' Bơm kim tiêm ', parentId: 'wz-1' },
          { id: 'wz-1', text: 'Trùng', parentId: null },
          { id: '', text: 'Thiếu id', parentId: null },
          { id: 'wz-3', text: '  ', parentId: null },
          null,
          'junk',
        ],
        'id',
        'text',
      ),
    ).toEqual([
      { value: 'wz-1', label: 'Vật tư y tế' },
      { value: 'wz-2', label: 'Bơm kim tiêm' },
    ]);
  });

  it('option rỗng gốc + cấp trên đã ngừng hiệu lực (ngoài zt=1) vẫn hiện mã để không mất preload', () => {
    const opts = dictSelectOptions([{ value: 'wz-1', label: 'Vật tư y tế' }], 'wz-old');
    expect(opts[0]).toEqual({ value: '', label: '==Vui lòng chọn==' });
    expect(opts).toContainEqual({ value: 'wz-old', label: 'wz-old' });
    expect(dictSelectOptions([], '')).toEqual([{ value: '', label: '==Vui lòng chọn==' }]);
  });

  it('A147 panel tra cứu thật ở don-vi-san-pham, không field sản phẩm giả', () => {
    const page = readApp('src/app/san-pham/don-vi-san-pham/page.tsx');
    expect(page).toContain('ProductUnitSelectClient');
    expect(page).not.toContain("name: 'minUnit'");
    expect(page).not.toContain("name: 'unitId'");
    expect(BASE_READ_ACTIONS['ProductUnit_GetProductUnitSelectJson']).toBe('rows');
  });
});
