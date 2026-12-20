import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { RECEIPT_DJLX_OPTIONS } from '@/lib/chung-tu';
import { wrapHerpParamPayload } from '@/lib/herp-actions';

/**
 * dot-1362 (xếp chồng dot-1358): lọc djlx mặc định 3 trang kho.
 * Căn cứ API gốc: ReceiptMainRequest.param = CrkdjSearchParamDTO có
 * djlx; KfCrkdjDmnService.GetCrkdjMainList thêm `AND dj.djlx=@djlx`
 * khi param.djlx non-empty (ngoài alldjlx IN theo from/cấp kho);
 * EnumOutOrInStorageBillType Wbrk=1/Wbck=2/Zjck=3/Slck=4/Nbth=5/
 * chukuzhikeshi=7. BFF herp-bff đã bọc djlx phẳng vào payload.param.
 * Mặc định qua searchField defaultValue (HerpViews load lần đầu +
 * state tìm kiếm đều lấy defaultValue), không fixedParams cứng:
 * người dùng vẫn chọn loại khác/Tất cả như ddlDJLX Query.cshtml gốc.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

const PAGES: Array<[string, string]> = [
  ['src/app/kho/nhap-kho/page.tsx', '1'],
  ['src/app/kho/xuat-kho/page.tsx', '2'],
  ['src/app/kho/xuat-truc-tiep/page.tsx', '3'],
];

describe('dot-1362 Herp kho djlx default filter', () => {
  it('mỗi trang kho mặc định đúng djlx, qua select dùng chung options', () => {
    for (const [path, djlx] of PAGES) {
      const src = read(path);
      expect(src, path).toContain(
        `{ name: 'djlx', label: 'Loại phiếu', type: 'select', defaultValue: '${djlx}', options: RECEIPT_DJLX_OPTIONS }`,
      );
      // Chỉ một khai báo djlx/trang, không khóa cứng fixedParams.
      expect(src.match(/name: 'djlx'/g), path).toHaveLength(1);
      expect(src, path).toContain("fixedParams: { from: 'query' }");
      expect(src, path).not.toMatch(/fixedParams: \{[^}]*djlx/);
      expect(src, path).toContain("action: 'ReceiptMain'");
    }
  });

  it('options = tập alldjlx from=query cấp kho 1, nhãn tiếng Việt', () => {
    expect(RECEIPT_DJLX_OPTIONS.map((o) => o.value)).toEqual([
      '1', '2', '3', '4', '5', '7',
    ]);
    const byValue = Object.fromEntries(
      RECEIPT_DJLX_OPTIONS.map((o) => [o.value, o.label]),
    );
    expect(byValue['1']).toBe('Nhập kho ngoài');
    expect(byValue['2']).toBe('Xuất kho ngoài');
    expect(byValue['3']).toBe('Xuất trực tiếp');
    expect(byValue['7']).toBe('Xuất kho đến khoa');
    for (const o of RECEIPT_DJLX_OPTIONS) {
      expect(o.label.trim().length).toBeGreaterThan(0);
      expect(o.label).not.toBe(o.value);
    }
  });

  it('BFF bọc djlx vào param (contract CrkdjSearchParamDTO)', () => {
    // dot-1658: wrap chuyển từ herp-bff sang HERP_PARAM_WRAP ở
    // herp-actions (dùng chung dateEndKeys); BFF vẫn gọi helper.
    const bff = read('src/lib/herp-bff.ts');
    expect(bff).toContain('wrapHerpParamPayload(action, payload);');
    const payload: Record<string, unknown> = { djlx: '3', page: 1, rows: 20 };
    wrapHerpParamPayload('ReceiptMain', payload);
    expect(payload).toEqual({ page: 1, rows: 20, param: { djlx: '3' } });
  });

  it('HerpViews: mặc định nạp lần đầu, chọn Tất cả/loại khác ghi đè được', () => {
    const views = read('src/components/HerpViews.tsx');
    // Load đầu + state search đều seed từ defaultValue của searchFields.
    expect(views.match(/f\.defaultValue != null/g)?.length).toBeGreaterThanOrEqual(2);
    // Select tự thêm Tất cả='' (gốc ddlDJLX "Tất cả"); giá trị rỗng bị
    // bỏ khi dựng params nên không gửi djlx -> xem mọi loại.
    expect(views).toContain('<option value="">{f.optionsEmptyLabel ?? \'Tất cả\'}</option>');
    expect(views).toContain('if (v.trim() && !excludedFromSearch.has(k)) params[k] = v.trim();');
  });

  it('trang chung-tu giữ chọn djlx không mặc định (Query gốc)', () => {
    const src = read('src/app/chung-tu/page.tsx');
    expect(src).toContain("{ name: 'djlx', label: 'Loại phiếu', type: 'select', optionsEmptyLabel: 'Tất cả', options: RECEIPT_DJLX_OPTIONS }");
    expect(src).not.toMatch(/name: 'djlx'[^}]*defaultValue/);
  });
});
