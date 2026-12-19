import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1568: cùng lớp residual dot-1564 (ô tìm panel paged gửi keyword
 * nhưng API không đọc req.keyword) ở 5 panel có gốc rõ ràng:
 * - duyet-mua-thuoc (PurchaseApproval): ô "Số chứng từ" #yyjhdh gửi
 *   yyjhdh; API GetPurchaseGridJson đọc req.yyjhdh, SQL yyjhdh like
 *   @yyjhdh+'%' (khớp tiền tố). Keyword cũ không lọc gì.
 * - duyet-gia duyệt + lịch sử (PriceAdjustmentApproval/History) và
 *   duoc-khoa/bao-cao tồn tổng (StockQuery SelectStockTotal): ô
 *   txtINPUTCODE "Mã thuốc Pinyin Tên" gửi inputCode; API đọc
 *   req.inputCode. Keyword cũ không lọc gì.
 * Fix dùng searchParam sẵn có (dot-1564), không đổi backend/ngữ nghĩa.
 * Panel mua-thuoc GetPurchaseGridJson không sửa: gốc Index không có ô
 * tìm text (chỉ kssj/jssj), chưa rõ map keyword sang field nào.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1568 PDS ô tìm gửi param gốc yyjhdh/inputCode thay keyword bị bỏ qua', () => {
  it('5 panel khai đúng searchParam theo gốc', () => {
    const duyetMua = readApp('src/app/duyet-mua-thuoc/page.tsx');
    expect(duyetMua).toContain(
      "listEndpoint: '/api/Purchase/GetPurchaseGridJson', paged: true,",
    );
    expect(duyetMua).toContain("searchPlaceholder: 'Số chứng từ', searchParam: 'yyjhdh'");
    expect(duyetMua.split("searchParam: 'yyjhdh'").length - 1).toBe(1);
    expect(duyetMua).not.toContain('Từ khóa chứng từ');

    const duyetGia = readApp('src/app/duyet-gia/page.tsx');
    expect(duyetGia).toContain(
      "listEndpoint: '/api/DrugStorage/SelectMedicineAdjustPriceApprovalInfoList', paged: true,",
    );
    expect(duyetGia).toContain(
      "listEndpoint: '/api/DrugStorage/SelectMedicineAdjustPriceHistoryInfoList', paged: true,",
    );
    expect(duyetGia.split("searchParam: 'inputCode'").length - 1).toBe(2);

    for (const page of ['duoc-khoa', 'bao-cao']) {
      const src = readApp(`src/app/${page}/page.tsx`);
      expect(src, page).toContain(
        "listEndpoint: '/api/PharmacyDrugStorage/SelectStockTotal', paged: true,",
      );
      expect(src, page).toContain("searchPlaceholder: 'Mã/tên thuốc', searchParam: 'inputCode'");
      expect(src.split("searchParam: 'inputCode'").length - 1, page).toBe(1);
    }
  });

  it('bằng chứng gốc: #yyjhdh -> yyjhdh, txtINPUTCODE -> inputCode', () => {
    const approval = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/OutOrInStoredManage/Views/Purchase/PurchaseApproval.cshtml',
    );
    expect(approval).toContain('<input id="yyjhdh"');
    expect(approval).toContain('yyjhdh: $("#yyjhdh").val()');
    for (const view of [
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/DrugStorage/PriceAdjustmentApproval.cshtml',
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/DrugStorage/PriceAdjustmentHistory.cshtml',
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDrugStorage/StockQuery.cshtml',
    ]) {
      const src = readRepo(view);
      expect(src, view).toContain('id="txtINPUTCODE"');
      expect(src, view).toContain('inputCode: inputCode');
    }
  });

  it('backend đọc req.yyjhdh/req.inputCode, không đọc req.keyword ở các action này; BFF không chặn', () => {
    const purchaseApi = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/PurchaseController.cs',
    );
    expect(purchaseApi).toContain('public string yyjhdh { get; set; }');
    expect(purchaseApi).toContain('req.ddzt, req.yyjhdh, req.gysCode, req.ddbh, req.ddyy');
    const purchaseRepo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/PurchaseRepo.cs',
    );
    expect(purchaseRepo).toContain('sql.Append(" and yyjhdh like @yyjhdh")');
    expect(purchaseRepo).toContain('new SugarParameter("@yyjhdh", yyjhdjh+\'%\')');

    const drugStorageApi = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/DrugStorageController.cs',
    );
    expect(drugStorageApi).toContain(
      'SelectMedicineAdjustPriceApprovalInfoList(p, req.inputCode, req.shzt)',
    );
    expect(drugStorageApi).toContain(
      'SelectMedicineAdjustPriceHistoryInfoList(p, req.inputCode, req.startTime, req.endTime)',
    );
    const stockApi = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/PharmacyDrugStorageController.cs',
    );
    expect(stockApi).toContain(
      'SelectStockTotal(p, req.inputCode, req.tybz, req.zt, req.noShow0Kc)',
    );
    // BFF sanitize không chặn yyjhdh/inputCode (không phải identity key).
    const parity = readApp('src/lib/pds-parity.ts');
    expect(parity).not.toContain("'yyjhdh'");
    expect(parity).not.toContain("'inputcode'");
  });
});
