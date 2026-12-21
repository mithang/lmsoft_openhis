import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HERP_READ_ACTIONS } from '@/lib/herp-actions';
import { mapYySupplierOptions } from '@/lib/mua-hang-yy';

/**
 * dot-2149 partial-fix103 (verify143, residual verify142):
 * mapYySupplierOptions từng trả [] khi data lạ (null/{data:[]}/
 * chuỗi) và nhận cả {rows} — fetchSuppliers (YyQueryView) +
 * loadSuppliers (HerpViews) hiện "Không có nhà cung cấp khớp
 * (rỗng thật từ hệ thống gốc)" giả.
 * Đối chiếu spec BFF trực tiếp: StorageSupplierList kind 'rows'
 * (herp-actions) qua HerpRowsSchema=pagedRows (herp-api
 * dot-2114, lọc dòng object) nên ok:true luôn kèm data mảng
 * dòng object, [] là rỗng thật; {rows} là dạng 'paged' của
 * action khác. Fix: data không phải mảng fail-closed ném lỗi
 * như fetchYy dot-2147, cả hai caller catch hiện supplierError;
 * [] thật + map py/name + bỏ dòng thiếu py giữ nguyên.
 */
describe('dot-2149 web-herp supplier data lạ fail-closed, không rỗng giả', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

  it('spec BFF: StorageSupplierList rows + HerpRowsSchema lọc dòng object', () => {
    expect(HERP_READ_ACTIONS.StorageSupplierList).toBe('rows');
    const api = read('src/lib/herp-api.ts');
    expect(api).toContain('export const HerpRowsSchema = pagedRows;');
    expect(api).toContain('const pagedRows = z.array(HerpRowSchema);'); // dot-2207 strict thay lọc
  });

  it('[] thật (không NCC khớp key) giữ nguyên rỗng', () => {
    expect(mapYySupplierOptions([])).toEqual([]);
  });

  it('mảng hợp lệ map py/name như cũ, bỏ dòng thiếu py/rác', () => {
    expect(mapYySupplierOptions([
      { Id: '1', py: 'CTA', name: 'Công ty A' },
      { Id: '2', py: '', name: 'Thiếu mã' },
      null, 'lạ',
      { Id: '3', py: 'CTB', name: '' },
    ])).toEqual([
      { py: 'CTA', name: 'Công ty A' },
      { py: 'CTB', name: 'CTB' },
    ]);
  });

  it('data không phải mảng -> ném lỗi, không [] giả', () => {
    for (const bad of [
      undefined, null, {}, { data: [] }, { rows: [] },
      { rows: [{ py: 'X', name: 'X Co' }] }, 'CTA', 0, true,
    ]) {
      expect(() => mapYySupplierOptions(bad), String(bad)).toThrow(
        'Dữ liệu trả về không đúng định dạng',
      );
    }
  });

  it('cả hai caller qua map + catch hiện supplierError, không nuốt []', () => {
    const yy = read('src/components/YyQueryView.tsx');
    expect(yy).toContain('return mapYySupplierOptions(json.data);');
    expect(yy).toContain("setSupplierError(friendlyErrorMessage(e, 'Không tải được danh sách nhà cung cấp'))");
    const views = read('src/components/HerpViews.tsx');
    expect(views).toContain('mapYySupplierOptions(await bffGet(action, params))');
    expect(views).toContain("'Không tải được danh sách nhà cung cấp'");
  });
});
