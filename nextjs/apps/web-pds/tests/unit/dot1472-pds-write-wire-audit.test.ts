import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1472: audit 4 endpoint write còn allowlist chưa wire.
 * 1. Purchase/PurchaseStateUpdate — WIRE một phần đúng gốc Index:
 *    btn_receive "Nghiệm thu" chỉ đơn Đã gửi báo cáo (ddzt=2) gửi
 *    { cgId, ddzt: 3 }; row action mua-thuoc when ddzt=['2'], thêm
 *    confirm (gốc không hỏi). Backend PurchaseRepo.PurchaseStateUpdate
 *    chặn cgId rỗng, ddzt ngoài 1..3, khác tổ chức/zt, chuyển trạng
 *    thái ngoài máy 1->2/1->3/2->1/2->3 và affected != số id.
 *    Duyệt/thu hồi/hủy của PurchaseApproval (1->2/2->1/1->3) KHÔNG
 *    wire: cùng ddzt nhưng nhãn màn duyệt (Chờ duyệt/Đã duyệt/Đã hủy)
 *    xung đột nhãn màn mua-thuoc (Đã lưu/Đã gửi báo cáo/Đã nghiệm
 *    thu) — residual cần quyết nhãn/màn duyệt riêng.
 * 2. Purchase/UpdateFph — WIRE đúng gốc PurchaseApproval/PurchaseView:
 *    ô nhập số hóa đơn chỉ hiện khi ddbh trống, confirm "Bạn có chắc
 *    muốn đổi số hóa đơn thành X không?", gửi { cgId, ddbh: fph }.
 *    Row action whenEmpty ddbh + prompt tối đa 20 ký tự; backend
 *    PurchaseDdbhUpdate chặn không tìm thấy/khác tổ chức, rỗng, >20.
 *    Không mở ghi đè số đã có (guard khi-trống của gốc giữ nguyên).
 * 3. DrugStockSearch/UpdateExpired — WIRE đúng gốc ExpiredDateManage
 *    (danh sách GetStockExpiredSearchByPage = thuoc-sap-het-han) nút
 *    "Sửa hạn sử dụng" + ExpiredDateForm bắt buộc hạn, gửi { kcId,
 *    yxq }; row action prompt ngày năm-tháng-ngày + confirm. Backend
 *    chặn khác tổ chức/sai định dạng; API chặn 0 dòng.
 * 4. PharmacyDrugStorage/UpdateFph — BLOCKED, không wire: gốc
 *    ReceiptApproval chỉ ô nhập khi fph dòng chi tiết trống, nhưng
 *    cổng mới chưa có danh sách chi tiết chứng từ theo dòng
 *    (SelectReceipDetailInfo) để giữ guard khi-trống; backend chỉ
 *    chặn rỗng/>50/khác tổ chức, không chặn ghi đè số hóa đơn của
 *    chứng từ đã duyệt. Panel nhập tay mã chi tiết ẩn = rủi ro ghi
 *    đè hóa đơn/tiền. Note blocked hiển thị ở chung-tu-nhap-xuat;
 *    mở khóa khi có danh sách chi tiết theo dòng guard khi-trống
 *    hoặc backend chặn ghi đè/đã duyệt.
 * ParityPanel thêm rowActions (when/whenEmpty/prompt/confirm/notice,
 * chuỗi lỗi trong data = thất bại như dot-1443); trang không khai
 * rowActions giữ hành vi cũ.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readApi = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers', rel), 'utf8');
const readWeb = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../Newtouch.HIS.PDS/Newtouch.PDS.Web', rel), 'utf8');
const readInfra = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure', rel), 'utf8');

describe('dot-1472 PDS write wire audit (3 wire theo dòng + 1 blocked)', () => {
  it('ParityPanel rowActions: guard when/whenEmpty, prompt validate, confirm {value}, lỗi data', () => {
    const panel = readApp('src/components/ParityPanel.tsx');
    expect(panel).toContain('rowActions?: ParityRowAction[];');
    expect(panel).toContain('export interface ParityRowAction {');
    expect(panel).toContain("whenEmpty?: string;");
    expect(panel).toContain("prompt?: { param: string; label: string; type?: 'text' | 'date'; maxLength?: number };");
    expect(panel).toContain('const entered = window.prompt(action.prompt.label);');
    expect(panel).toContain('if (action.prompt.maxLength && value.length > action.prompt.maxLength)');
    expect(panel).toContain("const m = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(value);");
    expect(panel).toContain("window.confirm(action.confirmLabel.replace('{value}', value))");
    expect(panel).toContain('...(action.fixedParams ?? {}),');
    expect(panel).toContain('[action.keyParam]: row[action.keyField],');
    expect(panel).toContain("if (typeof data === 'string' && data.trim() !== '') throw new Error(data);");
    expect(panel).toContain('config.formFields || config.deleteEndpoint || config.rowActions?.length');
    // Mặc định cũ giữ nguyên cho trang không khai rowActions.
    expect(panel).toContain("{config.deleteButtonLabel ?? 'Xóa'}");
    expect(panel).toContain("setNotice(config.deleteNotice ?? 'Đã xóa.');");
  });

  it('PurchaseStateUpdate: Nghiệm thu ddzt 2->3 ở mua-thuoc, đúng gốc Index + máy trạng thái backend', () => {
    const page = readApp('src/app/mua-thuoc/page.tsx');
    expect(page).toContain("{ endpoint: '/api/Purchase/PurchaseStateUpdate', label: 'Nghiệm thu', keyParam: 'cgId', keyField: 'cgId',");
    expect(page).toContain("fixedParams: { ddzt: 3 }, when: { field: 'ddzt', values: ['2'] },");
    expect(page).toContain('Sau nghiệm thu đơn chuyển sang Đã nghiệm thu và không thu hồi được.');
    expect(page).toContain("notice: 'Đã nghiệm thu đơn mua.'");
    // Không tự wire duyệt/thu hồi/hủy của màn duyệt (nhãn xung đột).
    expect(page).not.toContain('fixedParams: { ddzt: 2 }');
    expect(page).not.toContain('fixedParams: { ddzt: 1 }');
    expect(page).toContain('nhãn xung đột với màn này');

    const view = readWeb('Areas/OutOrInStoredManage/Views/Purchase/Index.cshtml');
    expect(view).toContain('if (rowData.ddzt != "Đã gửi báo cáo")');
    expect(view).toContain('url: "/OutOrInStoredManage/Purchase/PurchaseStateUpdate"');
    expect(view).toContain('data: { cgId: rowData.cgId ,ddzt:3}');
    const approval = readWeb('Areas/OutOrInStoredManage/Views/Purchase/PurchaseApproval.cshtml');
    expect(approval).toContain("if (cellvalue == 1) return 'Chờ duyệt';");
    expect(approval).toContain("else if (cellvalue == 3) return 'Đã hủy';");
    const api = readApi('PurchaseController.cs');
    expect(api).toContain('_purchaseRepo.PurchaseStateUpdate(req.cgId, req.ddzt, req.OrganizeId);');
    const repo = readInfra('PharmacyDrugStorage/PurchaseRepo.cs');
    expect(repo).toContain('if (ddzt < 1 || ddzt > 3) throw new FailedException("Trạng thái đơn hàng không hợp lệ.");');
    expect(repo).toContain('bool ok = (cur == 1 && (ddzt == 2 || ddzt == 3)) || (cur == 2 && (ddzt == 1 || ddzt == 3));');
    expect(repo).toContain('if (affected != ids.Count) throw new FailedException("Cập nhật trạng thái đơn hàng thất bại.");');
    expect(readApp('src/lib/pds-parity-allowlist.ts')).toContain(
      "{ path: '/api/Purchase/PurchaseStateUpdate', write: true },",
    );
  });

  it('Purchase/UpdateFph: bổ sung số hóa đơn chỉ khi ddbh trống, prompt <=20, confirm gốc', () => {
    const page = readApp('src/app/mua-thuoc/page.tsx');
    expect(page).toContain("{ endpoint: '/api/Purchase/UpdateFph', label: 'Bổ sung số hóa đơn', keyParam: 'cgId', keyField: 'cgId',");
    expect(page).toContain("whenEmpty: 'ddbh',");
    expect(page).toContain("prompt: { param: 'ddbh', label: 'Nhập số hóa đơn (tối đa 20 ký tự)', maxLength: 20 },");
    expect(page).toContain("confirmLabel: 'Bạn có chắc muốn đổi số hóa đơn thành {value} không?',");
    expect(page).toContain("notice: 'Đã bổ sung số hóa đơn.'");

    for (const view of [
      'Areas/OutOrInStoredManage/Views/Purchase/PurchaseApproval.cshtml',
      'Areas/OutOrInStoredManage/Views/Purchase/PurchaseView.cshtml',
    ]) {
      const src = readWeb(view);
      expect(src, view).toContain('cellvalue === "" || cellvalue === null');
      expect(src, view).toContain('Bạn có chắc muốn đổi số hóa đơn thành ');
      expect(src, view).toContain('url: "/OutOrInStoredManage/Purchase/UpdateFph"');
      expect(src, view).toContain('data: { cgId: cgId, ddbh: fph }');
    }
    const web = readWeb('Areas/OutOrInStoredManage/Controllers/PurchaseController.cs');
    expect(web).toContain('public IActionResult UpdateFph(string cgId, string ddbh)');
    expect(web).toContain('_purchaseRepo.PurchaseDdbhUpdate(cgId, ddbh, this.OrganizeId);');
    const api = readApi('PurchaseController.cs');
    expect(api).toContain('_purchaseRepo.PurchaseDdbhUpdate(req.cgId, req.ddbh, req.OrganizeId);');
    const repo = readInfra('PharmacyDrugStorage/PurchaseRepo.cs');
    expect(repo).toContain('if (string.IsNullOrWhiteSpace(ddbh)) throw new FailedException("Số đơn hàng không được để trống.");');
    expect(repo).toContain('if (ddbh.Length > 20) throw new FailedException("Số đơn hàng không vượt quá 20 ký tự.");');
    expect(readApp('src/lib/pds-parity-allowlist.ts')).toContain(
      "{ path: '/api/Purchase/UpdateFph', write: true },",
    );
  });

  it('UpdateExpired: sửa hạn dùng theo dòng kcId ở thuoc-sap-het-han, đúng gốc ExpiredDateManage/Form', () => {
    const page = readApp('src/app/thuoc-sap-het-han/page.tsx');
    expect(page).toContain("listEndpoint: '/api/DrugStockSearch/GetStockExpiredSearchByPage'");
    expect(page).toContain("{ endpoint: '/api/DrugStockSearch/UpdateExpired', label: 'Sửa hạn sử dụng', keyParam: 'kcId', keyField: 'kcId',");
    expect(page).toContain("prompt: { param: 'yxq', label: 'Nhập hạn dùng mới (năm-tháng-ngày, ví dụ: 2030-12-31)', type: 'date' },");
    expect(page).toContain("confirmLabel: 'Bạn có chắc muốn sửa hạn dùng thành {value} không?',");
    expect(page).toContain("notice: 'Đã sửa hạn dùng.'");
    expect(readApp('src/app/thuoc-qua-han/page.tsx')).toContain(
      'sửa hạn dùng theo dòng ở trang Thuốc sắp hết hạn.',
    );

    const view = readWeb('Areas/StorageManage/Views/DrugStockSearch/ExpiredDateManage.cshtml');
    expect(view).toContain('url: "/StorageManage/DrugStockSearch/GetStockExpiredSearchByPage"');
    expect(view).toContain("value='Sửa hạn sử dụng'");
    expect(view).toContain('url: "/StorageManage/DrugStockSearch/UpdateExpired"');
    expect(view).toContain('param: { kcId: obj.kcId, yxq: obj.yxq }');
    const form = readWeb('Areas/StorageManage/Views/DrugStockSearch/ExpiredDateForm.cshtml');
    expect(form).toContain('$.modalAlert("Hạn dùng là bắt buộc", \'warning\');');
    const api = readApi('DrugStockSearchController.cs');
    expect(api).toContain('var rows = _kcxxRepo.UpdateExpired(req.kcId, req.yxq, req.OrganizeId);');
    expect(api).toContain('if (rows <= 0) throw new FailedException("Sửa hạn dùng thất bại");');
    const repo = readInfra('PharmacyDrugStorage/SysMedicineStockInfoRepo.cs');
    expect(repo).toContain('var entity = this.FindEntity(p => p.kcId == kcId && p.OrganizeId == organizeId);');
    expect(repo).toContain('if (!DateTime.TryParse(yxq, out var yxqDate)) throw new FailedException("Hạn dùng không đúng định dạng ngày giờ");');
    expect(readApp('src/lib/pds-parity-allowlist.ts')).toContain(
      "{ path: '/api/DrugStockSearch/UpdateExpired', write: true },",
    );
  });

  it('PharmacyDrugStorage/UpdateFph BLOCKED: không wire ở bất kỳ trang nào, note + lý do gốc/backend khóa', () => {
    const appDir = join(process.cwd(), 'src/app');
    for (const d of readdirSync(appDir, { withFileTypes: true }).filter((x) => x.isDirectory())) {
      let src: string;
      try {
        src = readApp(`src/app/${d.name}/page.tsx`);
      } catch {
        continue;
      }
      expect(src, d.name).not.toContain("endpoint: '/api/PharmacyDrugStorage/UpdateFph'");
      expect(src, d.name).not.toContain('rowActions: [\n          { endpoint: \'/api/PharmacyDrugStorage/UpdateFph\'');
    }
    const page = readApp('src/app/chung-tu-nhap-xuat/page.tsx');
    expect(page).toContain('dot-1472 BLOCKED PharmacyDrugStorage/UpdateFph');
    expect(page).toContain('Bổ sung số hóa đơn cho chi tiết chứng từ chưa mở trên cổng mới');
    expect(page).toContain('không chặn sửa số hóa đơn của chứng từ đã duyệt');
    expect(page).toContain('mở ghi tay có rủi ro ghi đè hóa đơn');

    // Gốc: chỉ ô nhập khi fph dòng chi tiết trống + confirm; gửi crkmxId+fph.
    const view = readWeb('Views/PharmacyDrugStorage/ReceiptApproval.cshtml');
    expect(view).toContain('cellvalue === "" || cellvalue === null');
    expect(view).toContain('url: "/PharmacyDrugStorage/UpdateFph"');
    expect(view).toContain('crkmxId: crkmxId, fph: fph');
    // Backend: chỉ rỗng/>50/khác tổ chức — không guard ghi đè/đã duyệt.
    const api = readApi('PharmacyDrugStorageController.cs');
    expect(api).toContain('throw new FailedException("Số hóa đơn không được để trống");');
    expect(api).toContain('throw new FailedException("Số hóa đơn tối đa 50 ký tự");');
    expect(api).toContain('_sysMedicineStorageIOReceiptDetailRepo.UpdateFph(req.crkmxId, req.fph, req.OrganizeId)');
    const repo = readInfra('PharmacyDrugStorage/SysMedicineStorageIOReceiptDetailRepo.cs');
    expect(repo).toContain('if (dj.OrganizeId != organizeId) throw new FailedException("Chi tiết chứng từ không thuộc kho của bạn");');
    expect(repo).not.toContain('shzt');
    // Allowlist giữ nguyên (parity inventory); BFF vẫn đòi session.
    expect(readApp('src/lib/pds-parity-allowlist.ts')).toContain(
      "{ path: '/api/PharmacyDrugStorage/UpdateFph', write: true },",
    );
  });
});
