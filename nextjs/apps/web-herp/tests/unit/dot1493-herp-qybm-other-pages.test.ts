import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HERP_READ_ACTIONS, wrapHerpParamPayload } from '@/lib/herp-actions';
import {
  buildYySupplierQuery, mapYySupplierOptions,
} from '@/lib/mua-hang-yy';

/**
 * dot-1493: floating selector qybm 3 trang residual dot-1483
 * (giao-hang/hoa-don/thanh-toan).
 * Gốc Delivery.cshtml/Bill.cshtml/BillPay.cshtml đều có ô #yq
 * "*Nhà cung cấp:" + placeholder "Vui lòng chọn nhà cung cấp" +
 * hidden #yqbm; newtouchBatchFloatingSelector
 * url /Storage/GetSupplierList, ajaxparameters key=#yq, colModel
 * Id ẩn/Mã=py/Nhà cung cấp=name, chọn dòng -> #yqbm=data-py,
 * #yq=data-name; postData qybm=#yqbm (BillPay QYBM trong main
 * YY157 gốc). Gốc //gridList() khi mở trang, btn_search chặn
 * "Vui lòng chọn nhà cung cấp" khi #yq trống.
 * Tái dùng helper/endpoint StorageSupplierList của dot-1483,
 * payload qybm=py nguyên như trước (không đổi tên trường/cursor).
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

const PAGES = [
  // dot-1524: cursor cố định fixedParams như postData gốc, không nhập tay.
  ['src/app/mua-hang/giao-hang/page.tsx', 'DeliveryGrid', "fixedParams: { psmxbhcxtj: '' }"],
  ['src/app/mua-hang/hoa-don/page.tsx', 'BillGrid', "fixedParams: { fpmxbhcxtj: '1' }"],
  ['src/app/mua-hang/thanh-toan/page.tsx', 'BillPayGrid', null],
] as const;

describe('dot-1493 Herp qybm selector giao-hang/hoa-don/thanh-toan', () => {
  it('cả 3 trang khai selector đúng gốc + manualLoad, trường khác nguyên', () => {
    for (const [path, action, cursor] of PAGES) {
      const page = read(path);
      expect(page, path).toContain(`action: '${action}', paged: false, manualLoad: true`);
      expect(page, path).toContain(
        "{ name: 'qybm', label: 'Nhà cung cấp', placeholder: 'Vui lòng chọn nhà cung cấp', required: true, supplierSelector: true }",
      );
      expect(page, path).not.toContain("label: 'Mã doanh nghiệp'");
      if (cursor) expect(page, path).toContain(cursor);
    }
  });

  it('nguồn selector tái dùng dot-1483: StorageSupplierList key=chữ gõ', () => {
    expect(HERP_READ_ACTIONS.StorageSupplierList).toBe('rows');
    expect(buildYySupplierQuery(' cong ty ')).toEqual({
      action: 'StorageSupplierList', key: 'cong ty',
    });
    expect(mapYySupplierOptions([
      { Id: '1', py: 'CTA', name: 'Công ty A' },
      { Id: '2', py: '', name: 'Thiếu mã' },
    ])).toEqual([{ py: 'CTA', name: 'Công ty A' }]);
  });

  it('payload: giao/hoa phẳng qybm+cursor, thanh-toan bọc main (dot-1524)', () => {
    expect(wrapHerpParamPayload('DeliveryGrid', { qybm: 'CTA', psmxbhcxtj: 'x' }))
      .toEqual({ qybm: 'CTA', psmxbhcxtj: 'x' });
    expect(wrapHerpParamPayload('BillGrid', { qybm: 'CTA', fpmxbhcxtj: '1' }))
      .toEqual({ qybm: 'CTA', fpmxbhcxtj: '1' });
    expect(wrapHerpParamPayload('BillPayGrid', { qybm: 'CTA' }))
      .toEqual({ main: { QSRQ: '', JZRQ: '', QYBM: 'CTA', FPDM: ' ', FPH: ' ', FPBHCXTJ: ' ' } });
  });

  it('component: chọn/sửa tay/không tự tải/guard đúng gốc', () => {
    const view = read('src/components/HerpViews.tsx');
    expect(view).toContain('f.supplierSelector');
    expect(view).toContain('buildYySupplierQuery');
    expect(view).toContain('mapYySupplierOptions');
    // Chọn dòng: search[qybm]=py (hidden #yqbm gốc), ô hiện tên (#yq).
    expect(view).toContain('[field]: option.py');
    expect(view).toContain('[field]: option.name');
    // Sửa tay xóa py đã chọn, không gửi mã cũ.
    expect(view).toContain("v[field] ? { ...v, [field]: '' } : v");
    // Chỉ gọi selector khi bấm/gõ, không tự tải lưới khi mở trang.
    expect(view).toContain('onFocus={() => void loadSuppliers(f.name, supplierText[f.name] ?? \'\')}');
    expect(view).toContain('onSupplierText(f.name, e.target.value)');
    expect(view).toContain('if (config.manualLoad) return;');
    expect(view).toContain('useState(!config.manualLoad)');
    // Guard btn_search gốc + caption/cột selector gốc.
    expect(view).toContain("setError('Vui lòng chọn nhà cung cấp')");
    expect(view).toContain('Nhà cung cấp vật tư');
    expect(view).toContain('{o.py}');
    expect(view).toContain('{o.name}');
  });
});
