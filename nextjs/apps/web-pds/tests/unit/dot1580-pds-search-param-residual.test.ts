import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1580: residual cùng lớp dot-1564/1568 (ô tìm panel paged gửi
 * keyword nhưng API không đọc req.keyword) ở 6 panel còn lại có gốc rõ:
 * - mua-thuoc panel hóa đơn (BillView): ô "Số hóa đơn" txt_fph, postData
 *   fph; API GetBillStoreGridJson đọc req.fph. (Gốc còn lỗi selector
 *   $("#fph") thay vì $("#txt_fph") nên ô tìm gốc chết; Next gửi đúng
 *   giá trị.) Kèm sửa backend PurchaseBillRepo: param @fph cũ
 *   "'%"+fph+"%'" chứa dấu nháy literal khiến LIKE không bao giờ khớp
 *   -> "%"+fph+"%" như mọi LIKE param khác của PDS.
 * - don-hang (ApplyOutStock): ô djh "Số đơn lĩnh" -> djh; API
 *   ApplyMainInfoSearch đọc req.djh, SQL Sldh LIKE '%'+@sldh+'%'.
 * - cap-phat-khoa (ApplyDelivery) + chuyen-kho (Transfer/Warehousing):
 *   ô sldh name=sldh qua formSerialize -> RequestInfo; API đọc req.sldh
 *   (GetMedicineRequestInfo / GetTransferOrders ủy thác cùng hàm).
 * - linh-thuoc (RequisitionSearchIndex): txtSLDH -> sldh; API
 *   RequisitionGridJson đọc req.sldh, SQL Sldh like @sldh (%..%).
 * - kiem-ke (StockInventory): txtSRM "Pinyin Mã Tên thuốc" -> srm; API
 *   SelectInventoryInfoList đọc req.srm, SQL yp.py/Ypmc LIKE @srm.
 * Không sửa: panel đơn mua mua-thuoc (Purchase/Index không có ô tìm
 * text, chỉ kssj/jssj) và xuat-kho (DirectDeliveryBatch chỉ lọc rkbm)
 * — chưa có map gốc cho ô keyword, để residual, không tự đoán.
 * Fix dùng searchParam sẵn có (dot-1564), không đổi ngữ nghĩa lọc.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

const PANELS: Record<string, { endpoint: string; placeholder: string; param: string }> = {
  'mua-thuoc': {
    endpoint: '/api/Purchase/GetBillStoreGridJson',
    placeholder: 'Số hóa đơn',
    param: 'fph',
  },
  'don-hang': {
    endpoint: '/api/Bill/ApplyMainInfoSearch',
    placeholder: 'Số đơn lĩnh',
    param: 'djh',
  },
  'cap-phat-khoa': {
    endpoint: '/api/DrugStorage/RequestInfo',
    placeholder: 'Số đơn lĩnh',
    param: 'sldh',
  },
  'chuyen-kho': {
    endpoint: '/api/OutOrInStored/RequestInfo',
    placeholder: 'Số đơn đăng ký',
    param: 'sldh',
  },
  'linh-thuoc': {
    endpoint: '/api/Pharmacy/RequisitionGridJson',
    placeholder: 'Số đơn lĩnh',
    param: 'sldh',
  },
  'kiem-ke': {
    endpoint: '/api/PharmacyDrugStorage/SelectInventoryInfoList',
    placeholder: 'Phiên âm/Tên thuốc',
    param: 'srm',
  },
};

describe('dot-1580 PDS ô tìm gửi param gốc fph/djh/sldh/srm thay keyword bị bỏ qua', () => {
  it('6 panel khai đúng searchParam theo gốc, mỗi trang đúng 1', () => {
    for (const [page, cfg] of Object.entries(PANELS)) {
      const src = readApp(`src/app/${page}/page.tsx`);
      expect(src, page).toContain(`listEndpoint: '${cfg.endpoint}', paged: true,`);
      expect(src, page).toContain(
        `searchPlaceholder: '${cfg.placeholder}', searchParam: '${cfg.param}'`,
      );
      expect(src.split('searchParam:').length - 1, page).toBe(1);
    }
    // Panel đơn mua chính: gốc không có ô tìm text -> dot-1612 ẩn ô
    // tìm chết bằng hideSearch (không tự đoán searchParam ddbh).
    const mua = readApp('src/app/mua-thuoc/page.tsx');
    expect(mua).toContain('hideSearch: true,');
    expect(mua).not.toContain("searchPlaceholder: 'Từ khóa đơn mua',");
    expect(mua).not.toContain("searchParam: 'ddbh'");
  });

  it('bằng chứng gốc: txt_fph/djh/sldh/txtSLDH/txtSRM -> param tương ứng', () => {
    const bill = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/OutOrInStoredManage/Views/Purchase/BillView.cshtml',
    );
    expect(bill).toContain('<input id="txt_fph"');
    expect(bill).toContain('fph: $("#fph").val()');

    const apply = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/BillManage/Views/ApplyBill/ApplyOutStock.cshtml',
    );
    expect(apply).toContain('id="djh" name="djh"');
    expect(apply).toContain('return { ffzt: ffzt, djh: djh, startTime: startTime, endTime: endTime };');

    for (const view of [
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/DrugStorage/ApplyDelivery.cshtml',
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/OutOrInStoredManage/Views/Transfer/Warehousing.cshtml',
    ]) {
      const src = readRepo(view);
      expect(src, view).toContain('id="sldh" name="sldh"');
      expect(src, view).toContain('postData: $("#form1").formSerialize()');
    }

    const req = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/Pharmacy/RequisitionSearchIndex.cshtml',
    );
    expect(req).toContain('id="txtSLDH"');
    expect(req).toContain('var sldh = $("#txtSLDH").val();');
    expect(req).toContain('sldh: sldh');

    const inv = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDrugStorage/StockInventory.cshtml',
    );
    expect(inv).toContain('id="txtSRM"');
    expect(inv).toContain('var srm = $("#txtSRM").val();');
    expect(inv).toContain('srm: srm');
  });

  it('backend đọc req.fph/djh/sldh/srm + SQL LIKE; BFF không chặn', () => {
    const purchaseApi = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/PurchaseController.cs',
    );
    expect(purchaseApi).toContain(
      'GetBillStoreGridJson(p, req.kssj, req.jssj, req.fph, req.OrganizeId, req.fpzt)',
    );
    const billRepo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/Purchase/PurchaseBillRepo.cs',
    );
    expect(billRepo).toContain('sql += " and fp.fph like @fph";');
    expect(billRepo).toContain('new SugarParameter("@fph", "%"+fph+"%")');
    expect(billRepo).not.toContain(`new SugarParameter("@fph", "'%"+fph+"%'")`);

    const billApi = readRepo('Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/BillController.cs');
    expect(billApi).toContain('GetApplyMainInfo(p, req.ffzt, req.djh, req.startTime, req.endTime,');
    const applyDmn = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/BillManage/ApplyDmnService.cs',
    );
    expect(applyDmn).toContain("AND sld.Sldh LIKE '%'+@sldh+'%'");

    const drugApi = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/DrugStorageController.cs',
    );
    expect(drugApi).toContain(
      'GetMedicineRequestInfo(p, req.sldh, req.slbm, ffzt, req.txtStartDate, req.txtEndDate)',
    );
    const outApi = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/OutOrInStoredController.cs',
    );
    expect(outApi).toContain('GetTransferOrders(req.sldh, req.yfbmCode,');
    const drugDmn = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/DrugStorage/DrugStorageDmnService.cs',
    );
    expect(drugDmn).toContain('AND a.Sldh LIKE @sldh');

    const pharmApi = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/PharmacyController.cs',
    );
    expect(pharmApi).toContain('req.startDate, req.endDate, req.sldh, slbm, ckbm, req.ffzt, allUseableFfzt)');
    const reqDmn = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/Pharmacy/RequisitionDmnService.cs',
    );
    expect(reqDmn).toContain('sb.Append(" and sld.Sldh like @sldh");');

    const stockApi = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/PharmacyDrugStorageController.cs',
    );
    expect(stockApi).toContain(
      'SelectInventoryInfoList(p, req.pdId, req.pdsj, req.srm, req.ypzt, req.yplb, req.kcxs ?? -1)',
    );
    const stockDmn = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/PharmacyDrugStorageDmnService.cs',
    );
    expect(stockDmn).toContain('AND (yp.py LIKE @srm OR yp.Ypmc LIKE @srm)');

    const parity = readApp('src/lib/pds-parity.ts');
    for (const key of ["'fph'", "'djh'", "'sldh'", "'srm'"]) {
      expect(parity).not.toContain(key);
    }
  });
});
