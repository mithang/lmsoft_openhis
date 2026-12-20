import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1740 (stacked dot-1736 da3acebaf) — residual cùng họ
 * dot-1694/1702/1736: header/form còn 'Bộ phận lĩnh/xuất' trong khi
 * gốc hiển thị đều là 'Khoa lĩnh'/'Khoa phát thuốc'
 * (ApplyOutStock + ApplyBill/Query slbmmc 'Khoa lĩnh', ApplyDelivery
 * formTitle 'Khoa lĩnh:', RequisitionForm formTitle 'Khoa phát
 * thuốc:' cho txtfybm). 'Bộ phận lĩnh' gốc chỉ ở cột bị comment
 * RequisitionSearchIndex; 'Bộ phận xuất' không có ở view gốc.
 * Placeholder 'Vui lòng nhập bộ phận lĩnh thuốc' GIỮ NGUYÊN vì gốc
 * ApplyDelivery/ApplyOutStock đúng vậy. Endpoint/key giữ nguyên.
 * Guard cũ dot1487/dot1694 khóa nhãn cũ đã cập nhật theo nhãn gốc.
 * Không đụng Shell/HO71/token #106/gys/backend.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1740 PDS Khoa lĩnh/Khoa phát thuốc đúng gốc linh-thuoc/cap-phat-khoa', () => {
  it('gốc: slbmmc Khoa lĩnh, formTitle Khoa lĩnh/Khoa phát thuốc, Bộ phận chỉ comment/placeholder', () => {
    const web = 'Newtouch.HIS.PDS/Newtouch.PDS.Web/';
    const out = readRepo(`${web}Areas/BillManage/Views/ApplyBill/ApplyOutStock.cshtml`);
    expect(out).toContain("{ label: 'Khoa lĩnh', name: 'slbmmc'");
    expect(out).toContain('placeholder="Vui lòng nhập bộ phận lĩnh thuốc"');
    const apply = readRepo(`${web}Views/DrugStorage/ApplyDelivery.cshtml`);
    expect(apply).toContain('Khoa lĩnh:');
    expect(apply).toContain('placeholder="Vui lòng nhập bộ phận lĩnh thuốc"');
    const form = readRepo(`${web}Views/Pharmacy/RequisitionForm.cshtml`);
    expect(form).toContain('Khoa phát thuốc:');
    expect(form).toContain('id="txtfybm"');
    const search = readRepo(`${web}Views/Pharmacy/RequisitionSearchIndex.cshtml`);
    expect(search).toContain("//{ label: 'Bộ phận lĩnh', name: 'slbmmc'");
    expect(search).not.toContain('Bộ phận xuất');
  });

  it('linh-thuoc/cap-phat-khoa: nhãn mới, không còn label/header Bộ phận', () => {
    const linh = readApp('src/app/linh-thuoc/page.tsx');
    expect(linh).toContain("{ key: 'slbmmc', header: 'Khoa lĩnh' }");
    expect(linh).toContain("{ name: 'fybmCode', label: 'Khoa phát thuốc', type: 'select', required: true, ...YFBM_OPTIONS }");
    expect(linh).toContain("{ name: 'slbmCode', label: 'Khoa lĩnh', type: 'select', required: true, ...YFBM_OPTIONS, defaultFirstOption: true }");
    const cap = readApp('src/app/cap-phat-khoa/page.tsx');
    // dot-1990: cap-phat-khoa có 2 field slbm — filter 'Khoa lĩnh (mã)'
    // (dot-1622) + form xuất kho 'Khoa lĩnh' kèm placeholder gốc.
    expect(cap).toContain("{ name: 'slbm', label: 'Khoa lĩnh (mã)', type: 'text', placeholder: 'Vui lòng nhập bộ phận lĩnh thuốc' }");
    expect(cap).toContain("{ name: 'slbm', label: 'Khoa lĩnh', placeholder: 'Vui lòng nhập bộ phận lĩnh thuốc' }");
    for (const page of [linh, cap]) {
      expect(page).not.toContain("label: 'Bộ phận");
      expect(page).not.toContain("header: 'Bộ phận");
    }
    // Placeholder gốc giữ nguyên.
    expect(cap).toContain("placeholder: 'Vui lòng nhập bộ phận lĩnh thuốc'");
  });

  it('giữ nguyên: endpoint/key/header đã đúng từ dot-1694/1702', () => {
    const linh = readApp('src/app/linh-thuoc/page.tsx');
    expect(linh).toContain("listEndpoint: '/api/Pharmacy/RequisitionGridJson', paged: true,");
    expect(linh).toContain("rowKey: 'sldId'");
    expect(linh).toContain("{ key: 'ckbmmc', header: 'Khoa phát thuốc' }");
    expect(linh).toContain("{ name: 'ffzt', label: 'Trạng thái cấp phát'");
    const cap = readApp('src/app/cap-phat-khoa/page.tsx');
    expect(cap).toContain("listEndpoint: '/api/DrugStorage/RequestInfo', paged: true,");
    expect(cap).toContain("endpoint: '/api/Bill/SubmitApplyOutStock'");
    expect(cap).toContain("{ key: 'Slbm', header: 'Khoa lĩnh' }");
    const don = readApp('src/app/don-hang/page.tsx');
    expect(don).toContain("{ key: 'slbmmc', header: 'Khoa lĩnh' }");
  });
});
