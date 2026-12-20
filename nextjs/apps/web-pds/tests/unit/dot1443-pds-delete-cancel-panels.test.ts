import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1443: wire delete/cancel/state còn thiếu trong allowlist (gap dot-1400:
 * PurchaseDelete, DeleteYzxx, CancelArrangement, Abandonzt, UpdateKcxxZt
 * có write:true nhưng 0 FE dùng). Cả 5 đều còn caller thật ở PDS Web gốc:
 * 1. PurchaseDelete — Purchase/Index btn_delete "Hủy bỏ", chỉ đơn Đã lưu
 *    (ddzt=1), gửi { cgId: rowData.cgId } -> row action mua-thuoc,
 *    keyParam/keyField cgId, deleteWhen ddzt=['1'] (backend cũng chặn).
 * 2. Bill/Abandonzt — ApplyOutStock nút "Kết thúc" ẩn khi ffzt All/Abandon,
 *    confirm gốc, gửi sldId (key:true) -> row action don-hang ffzt 0/1.
 *    API port trả chuỗi lỗi trong data kèm SUCCESS (Web gốc Error(result))
 *    nên ParityPanel coi chuỗi không rỗng là thất bại.
 * 3. DrugStorage/Abandonzt — ApplyDelivery/Warehousing nút "Kết thúc" gửi
 *    id=rowId (sldId key:true), chỉ ffzt None/Part -> row action
 *    cap-phat-khoa keyParam 'id' keyField 'sldId' (khác tên param với Bill).
 *    Gốc không hỏi xác nhận; bản này thêm confirm tiếng Việt trước ghi.
 * 4. DeleteYzxx (F7) + CancelArrangement (F6) — DispenseIndex dòng chi tiết
 *    GetDispenseDrugDetail (yzId/zxId/ypCode/ph/pc), confirm gốc; kho gốc
 *    Constants.CurrentYfbm -> select yfbmCode cho CancelArrangement.
 *    Danh sách bệnh nhân FE (DispensePatientInfoQuery) chỉ có zyh nên
 *    panel nhập mã dòng chi tiết như các panel hiện có trên trang.
 * 5. UpdateKcxxZt — StockQuery toggle kczt dòng chi tiết lô gửi
 *    ypdm/ph/pc/zt (1 hiệu lực, 0 không), kho từ phiên -> panel ton-kho
 *    select yfbmCode + zt bắt buộc không mặc định (tránh lật nhầm trạng thái).
 * ParityPanel thêm deleteButtonLabel/deleteNotice/deleteWhen (mặc định cũ
 * Xóa/Đã xóa./luôn hiện giữ nguyên cho khang-sinh, tu-dien).
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readApi = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers', rel), 'utf8');
const readWeb = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../Newtouch.HIS.PDS/Newtouch.PDS.Web', rel), 'utf8');

/** Đoạn config của một panel: từ endpoint tới StockActionPanel kế tiếp. */
function panelSegment(page: string, endpoint: string): string {
  const start = page.indexOf(`endpoint: '${endpoint}'`);
  expect(start, endpoint).toBeGreaterThan(-1);
  const next = page.indexOf('StockActionPanel', start + 10);
  return page.slice(start, next > -1 ? next : undefined);
}

describe('dot-1443 PDS delete/cancel/state panels', () => {
  it('ParityPanel: nhãn/thông điệp/guard trạng thái + chuỗi lỗi data, mặc định cũ giữ nguyên', () => {
    const panel = readApp('src/components/ParityPanel.tsx');
    expect(panel).toContain('deleteButtonLabel?: string;');
    expect(panel).toContain('deleteNotice?: string;');
    expect(panel).toContain('deleteWhen?: { field: string; values: string[] };');
    expect(panel).toContain(
      // dot-2063: trạng thái rác không khớp deleteWhen (identityText).
      'config.deleteWhen.values.includes(identityText(row[config.deleteWhen.field]))',
    );
    expect(panel).toContain("{config.deleteButtonLabel ?? 'Xóa'}");
    expect(panel).toContain("setNotice(config.deleteNotice ?? 'Đã xóa.');");
    expect(panel).toContain("if (typeof data === 'string' && data.trim() !== '') throw new Error(data);");
    // Param khóa vẫn gửi đúng một keyParam từ keyField của dòng (dot-1400).
    expect(panel).toContain(
      'await callParity(config.deleteEndpoint, { [config.keyParam]: row[config.keyField] })',
    );
    // Trang xóa cũ không khai guard/nhãn mới -> hành vi cũ nguyên vẹn.
    for (const page of ['src/app/khang-sinh/page.tsx', 'src/app/tu-dien/page.tsx']) {
      const src = readApp(page);
      expect(src, page).not.toContain('deleteWhen');
      expect(src, page).not.toContain('deleteButtonLabel');
    }
  });

  it('PurchaseDelete: row action Hủy bỏ cgId chỉ ddzt=1, đúng gốc/API/allowlist', () => {
    const page = readApp('src/app/mua-thuoc/page.tsx');
    expect(page).toContain("deleteEndpoint: '/api/Purchase/PurchaseDelete', keyParam: 'cgId', keyField: 'cgId',");
    expect(page).toContain("deleteButtonLabel: 'Hủy bỏ', deleteNotice: 'Đã hủy bỏ đơn mua.',");
    expect(page).toContain("deleteWhen: { field: 'ddzt', values: ['1'] },");
    expect(page).toContain('Chỉ hủy được đơn đang ở trạng thái Đã lưu.');

    const view = readWeb('Areas/OutOrInStoredManage/Views/Purchase/Index.cshtml');
    expect(view).toContain('url: "/OutOrInStoredManage/Purchase/PurchaseDelete"');
    expect(view).toContain('data: { cgId: rowData.cgId }');
    expect(view).toContain('if (rowData.ddzt != "Đã lưu")');
    const web = readWeb('Areas/OutOrInStoredManage/Controllers/PurchaseController.cs');
    expect(web).toContain('public IActionResult PurchaseDelete(string cgId)');
    const api = readApi('PurchaseController.cs');
    expect(api).toContain('_purchaseRepo.PurchaseDelete(req.cgId, req.OrganizeId);');
    expect(readApp('src/lib/pds-parity-allowlist.ts')).toContain(
      "{ path: '/api/Purchase/PurchaseDelete', write: true },",
    );
  });

  it('Abandonzt hai biến thể: Bill sldId ở don-hang, DrugStorage id=sldId ở cap-phat-khoa, ffzt 0/1', () => {
    const donHang = readApp('src/app/don-hang/page.tsx');
    expect(donHang).toContain("deleteEndpoint: '/api/Bill/Abandonzt', keyParam: 'sldId', keyField: 'sldId',");
    expect(donHang).toContain("deleteWhen: { field: 'ffzt', values: ['0', '1'] },");
    expect(donHang).toContain(
      "deleteLabel: 'Bạn có chắc muốn chấm dứt không? Sau khi chấm dứt sẽ không thể tiếp tục phát thuốc!',",
    );
    const capPhat = readApp('src/app/cap-phat-khoa/page.tsx');
    expect(capPhat).toContain("deleteEndpoint: '/api/DrugStorage/Abandonzt', keyParam: 'id', keyField: 'sldId',");
    expect(capPhat).toContain("deleteWhen: { field: 'ffzt', values: ['0', '1'] },");
    for (const page of [donHang, capPhat]) {
      expect(page).toContain("deleteButtonLabel: 'Kết thúc', deleteNotice: 'Đã kết thúc phiếu lĩnh.',");
    }

    // Gốc Bill: nút ẩn khi All/Abandon, sldId là khóa chính, confirm nguyên văn.
    const applyOut = readWeb('Areas/BillManage/Views/ApplyBill/ApplyOutStock.cshtml');
    expect(applyOut).toContain('url: "/BillManage/ApplyBill/Abandonzt?sldId=" + id');
    expect(applyOut).toContain('{ label: "Khóa chính", name: "sldId", hidden: true, key: true }');
    expect(applyOut).toContain('Sau khi chấm dứt sẽ không thể tiếp tục phát thuốc!');
    expect(readWeb('Areas/BillManage/Controllers/ApplyBillController.cs')).toContain(
      'public IActionResult Abandonzt(string sldId)',
    );
    // Gốc DrugStorage: id là rowId của sldId, chỉ None/Part mới gọi.
    const applyDelivery = readWeb('Views/DrugStorage/ApplyDelivery.cshtml');
    expect(applyDelivery).toContain('url: "/DrugStorage/Abandonzt?id=" + id');
    expect(applyDelivery).toContain('zt === @((int)EnumSLDDeliveryStatus.None)');
    expect(readWeb('Controllers/DrugStorageController.cs')).toContain(
      'public IActionResult Abandonzt(string id)',
    );
    // API port: Bill đọc req.sldId, DrugStorage đọc req.id.
    expect(readApi('BillController.cs')).toContain(
      '_applySvc.UpgradeStatus(req.sldId, (int)EnumSLDDeliveryStatus.Abandon, req.OrganizeId)',
    );
    expect(readApi('DrugStorageController.cs')).toContain('_drugStorageDmnService.UpgradeStatus(req.id);');
    const allow = readApp('src/lib/pds-parity-allowlist.ts');
    expect(allow).toContain("{ path: '/api/Bill/Abandonzt', write: true },");
    expect(allow).toContain("{ path: '/api/DrugStorage/Abandonzt', write: true },");
  });

  it('DeleteYzxx + CancelArrangement: panel F7/F6 đủ param dòng chi tiết + confirm gốc', () => {
    const page = readApp('src/app/phat-thuoc-noi-tru/page.tsx');
    const del = panelSegment(page, '/api/HospitalizationPharmacy/DeleteYzxx');
    expect(del).toContain("confirmText: 'Bạn có chắc thực hiện xóa y lệnh không?',");
    expect(del).toContain("{ name: 'yzId', label: 'Mã y lệnh', required: true }");
    expect(del).toContain("{ name: 'zxId', label: 'Mã thực hiện y lệnh', required: true }");
    expect(del).not.toContain('yfbmCode');
    const cancel = panelSegment(page, '/api/HospitalizationPharmacy/CancelArrangement');
    expect(cancel).toContain("confirmText: 'Bạn có chắc thực hiện hủy xếp thuốc không?',");
    expect(cancel).toContain("{ name: 'yfbmCode', label: 'Kho / nhà thuốc', type: 'select', required: true");
    for (const name of ['yzId', 'zxId', 'ypCode', 'ph', 'pc']) {
      expect(cancel, name).toContain(`{ name: '${name}',`);
      expect(cancel, name).toContain('required: true }');
    }
    // Panel mới nằm trước ApplyNoReturnDrugs: đoạn sau nó vẫn không có field
    // yfbmCode (khóa regression dot-1400).
    const retStart = page.indexOf("/api/HospitalizationPharmacy/ApplyNoReturnDrugs'");
    expect(page.slice(retStart)).not.toContain("{ name: 'yfbmCode'");

    const view = readWeb('Views/HospitalizationPharmacy/DispenseIndex.cshtml');
    expect(view).toContain('url: "/HospitalizationPharmacy/DeleteYzxx"');
    expect(view).toContain('yzId: data.yzId, zxId: data.zxId');
    expect(view).toContain('url: "/HospitalizationPharmacy/CancelArrangement"');
    expect(view).toContain('pc: data.pc, ph: data.ph, ypCode: data.ypCode, zxId: data.zxId, yzId: data.yzId');
    const web = readWeb('Controllers/HospitalizationPharmacyController.cs');
    expect(web).toContain('public IActionResult DeleteYzxx(string yzId, string zxId)');
    expect(web).toContain(
      'public IActionResult CancelArrangement(string pc, string ph, string ypCode, string zxId, string yzId)',
    );
    expect(web).toContain('yfbmCode = Constants.CurrentYfbm.yfbmCode');
    const api = readApi('HospitalizationPharmacyController.cs');
    expect(api).toContain('ThrowIfError(_disp.DeleteYzxx(req.yzId, req.zxId, req.OrganizeId, req.UserCode));');
    expect(api).toContain('yfbmCode = req.yfbmCode,');
    const allow = readApp('src/lib/pds-parity-allowlist.ts');
    expect(allow).toContain("{ path: '/api/HospitalizationPharmacy/DeleteYzxx', write: true },");
    expect(allow).toContain("{ path: '/api/HospitalizationPharmacy/CancelArrangement', write: true },");
  });

  it('UpdateKcxxZt: panel ton-kho ypdm/ph/pc/zt + yfbmCode, zt không mặc định', () => {
    const page = readApp('src/app/ton-kho/page.tsx');
    const seg = panelSegment(page, '/api/DrugStockSearch/UpdateKcxxZt');
    expect(seg).toContain('confirmText:');
    expect(seg).toContain("{ name: 'yfbmCode', label: 'Kho / nhà thuốc', type: 'select', required: true");
    expect(seg).toContain("{ name: 'ypdm', label: 'Mã thuốc', required: true }");
    expect(seg).toContain("{ name: 'ph', label: 'Số lô', required: true }");
    expect(seg).toContain("{ name: 'pc', label: 'Lô', required: true }");
    expect(seg).toContain(
      "{ name: 'zt', label: 'Trạng thái tồn kho', type: 'select', required: true, options: [{ value: '1', label: 'Hiệu lực' }, { value: '0', label: 'Không hiệu lực' }] }",
    );

    const view = readWeb('Areas/StorageManage/Views/DrugStockSearch/StockQuery.cshtml');
    expect(view).toContain('url: "/StorageManage/DrugStockSearch/UpdateKcxxZt"');
    expect(view).toContain('ypdm: ypdm, ph: ph, pc: pc, zt: zt');
    const web = readWeb('Areas/StorageManage/Controllers/DrugStockSearchController.cs');
    expect(web).toContain('public IActionResult UpdateKcxxZt(string ypdm, string ph, string pc, string zt)');
    expect(web).toContain('Constants.CurrentYfbm.yfbmCode');
    const api = readApi('DrugStockSearchController.cs');
    expect(api).toContain(
      '_kcxxRepo.UpdateZt(req.ypdm, req.ph, req.pc, req.zt, req.yfbmCode, req.OrganizeId)',
    );
    expect(readApp('src/lib/pds-parity-allowlist.ts')).toContain(
      "{ path: '/api/DrugStockSearch/UpdateKcxxZt', write: true },",
    );
  });
});
