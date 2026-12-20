import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1518: mở khóa residual BLOCKED dot-1472 PharmacyDrugStorage/UpdateFph
 * bằng danh sách chi tiết theo dòng đúng gốc ReceiptApproval:
 * - Chính SelectReceiptMainInfo?from=approval, mặc định shzt=0 Chưa duyệt,
 *   kho theo phiên (dot-1487); chọn Chi tiết -> SelectReceipDetailInfo
 *   { crkId, djlx } lấy từ dòng chính (gốc btn_selectrow), grid chi tiết
 *   ReceiptQueryDetailVO (crkmxId ẩn, fph, yplbmc, ypmc, sl, dw, gg, ph,
 *   pc, sccj, pjze, ljze, jj, zje, jxcj, kl).
 * - Bổ sung số hóa đơn chỉ khi fph dòng chi tiết trống (gốc formatter ô
 *   nhập khi cellvalue ""/null) + confirm nguyên văn + gửi { crkmxId, fph },
 *   prompt tối đa 50 (backend chặn rỗng/>50/khác tổ chức; không chặn ghi
 *   đè/đã duyệt — guard khi-trống UI của gốc, residual race ghi rõ).
 * - ParityPanel detail dùng chung: param từ dòng chính, xóa chi tiết khi
 *   tải lại chính (gốc clearGridData), row action chi tiết tải lại chi
 *   tiết sau ghi; trang không khai detail giữ hành vi cũ.
 * - Backend tối thiểu: API SelectReceipDetailInfo gọi thẳng DmnService với
 *   req.OrganizeId thay App đọc OperatorProvider cookie (null qua BFF khi
 *   thiếu cookie SSO), giữ validation App; SQL chi tiết lọc thêm
 *   crkdj.OrganizeId = @Organizeid (tham số đã truyền nhưng chưa dùng).
 * Residual yfbmjb (from=approval mặc định djlx 1,2,5, nhà thuốc 3,4,6
 * chưa hiện) đã đóng ở dot-1537: backend tự suy yfbmjb theo kho đã chọn.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readApi = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers', rel), 'utf8');
const readWeb = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../Newtouch.HIS.PDS/Newtouch.PDS.Web', rel), 'utf8');
const readInfra = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure', rel), 'utf8');

describe('dot-1518 PDS PharmacyDrugStorage detail list/guard + UpdateFph', () => {
  it('ParityPanel detail: param từ dòng chính, xóa chi tiết khi tải lại chính, guard whenEmpty dùng chung', () => {
    const panel = readApp('src/components/ParityPanel.tsx');
    expect(panel).toContain('detail?: ParityDetailConfig;');
    expect(panel).toContain('export interface ParityDetailConfig {');
    expect(panel).toContain('params: Record<string, string>;');
    expect(panel).toContain('Object.entries(config.detail.params).map(([param, field]) => [param, row[field]])');
    expect(panel).toContain('const data = await callParity<unknown>(config.detail.endpoint, params);');
    // Tải lại chính xóa chi tiết cũ (gốc clearGridData) + chống race detailSeq.
    expect(panel).toContain('detailSeq.current += 1;');
    expect(panel).toContain('setDetailRow(null);');
    expect(panel).toContain('if (my !== detailSeq.current) return;');
    // Guard row action dùng chung chính/chi tiết, chi tiết tải lại chi tiết.
    expect(panel).toContain('function rowActionButtons(');
    expect(panel).toContain("String(row[a.whenEmpty]).trim() === ''");
    expect(panel).toContain('detailRow ? loadDetail(detailRow) : Promise.resolve()');
    expect(panel).toContain('Chọn Chi tiết ở một dòng phía trên để xem danh sách chi tiết.');
  });

  it('chung-tu-nhap-xuat: chính approval shzt=0 + chi tiết theo dòng + UpdateFph chỉ khi fph trống', () => {
    const page = readApp('src/app/chung-tu-nhap-xuat/page.tsx');
    expect(page).toContain("listEndpoint: '/api/PharmacyDrugStorage/SelectReceiptMainInfo', paged: true,");
    expect(page).toContain("listParams: { from: 'approval', qsrj, jsrj },");
    expect(page).toContain("{ name: 'shzt', label: 'Trạng thái duyệt', defaultValue: '0', options: [");
    expect(page).toContain("labels: { '0': 'Chưa duyệt', '1': 'Đã đạt', '2': 'Không đạt', '3': 'Đã hủy' }");
    expect(page).toContain("endpoint: '/api/PharmacyDrugStorage/SelectReceipDetailInfo',");
    expect(page).toContain("params: { crkId: 'crkId', djlx: 'djlx' },");
    expect(page).toContain("rowKey: 'crkmxId',");
    for (const key of ['fph', 'yplbmc', 'ypmc', 'sl', 'dw', 'gg', 'ph', 'pc', 'sccj', 'pjze', 'ljze', 'jj', 'zje', 'jxcj', 'kl']) {
      expect(page, key).toContain(`{ key: '${key}',`);
    }
    // Đúng một chỗ wire UpdateFph, trong detail rowActions, guard khi-trống.
    expect(page.split('/api/PharmacyDrugStorage/UpdateFph').length - 1).toBe(1);
    expect(page).toContain("{ endpoint: '/api/PharmacyDrugStorage/UpdateFph', label: 'Bổ sung số hóa đơn', keyParam: 'crkmxId', keyField: 'crkmxId',");
    expect(page).toContain("whenEmpty: 'fph',");
    expect(page).toContain("prompt: { param: 'fph', label: 'Số hóa đơn', maxLength: 50 },");
    expect(page).toContain("confirmLabel: 'Bạn có chắc muốn đổi số hóa đơn thành {value} không?',");
    expect(page).toContain("notice: 'Đổi số hóa đơn thành công.'");
    expect(page).not.toContain('dot-1472 BLOCKED PharmacyDrugStorage/UpdateFph');
    expect(page).not.toContain('Bổ sung số hóa đơn cho chi tiết chứng từ chưa mở trên cổng mới');
    // dot-1537 đóng residual yfbmjb: trang ghi nhóm djlx theo kho đã chọn,
    // không còn tuyên bố nhà thuốc 3,4,6 chưa hiện.
    expect(page).toContain('kho thuốc loại 1,2,5, nhà thuốc loại 3,4,6');
    expect(page).not.toContain('chứng từ nhà thuốc 3,4,6 chưa hiện');
  });

  it('không trang nào khác wire PharmacyDrugStorage/UpdateFph (không nhập tay mã ẩn)', () => {
    const appDir = join(process.cwd(), 'src/app');
    for (const d of readdirSync(appDir, { withFileTypes: true }).filter((x) => x.isDirectory())) {
      if (d.name === 'chung-tu-nhap-xuat') continue;
      let src: string;
      try {
        src = readApp(`src/app/${d.name}/page.tsx`);
      } catch {
        continue;
      }
      expect(src, d.name).not.toContain('/api/PharmacyDrugStorage/UpdateFph');
      expect(src, d.name).not.toContain('/api/PharmacyDrugStorage/SelectReceipDetailInfo');
    }
  });

  it('bằng chứng gốc ReceiptApproval/VO: chi tiết theo crkId+djlx, ô fph chỉ khi trống, confirm gốc', () => {
    const view = readWeb('Views/PharmacyDrugStorage/ReceiptApproval.cshtml');
    expect(view).toContain('url: "/PharmacyDrugStorage/SelectReceiptMainInfo?from=approval"');
    expect(view).toContain('url: "/PharmacyDrugStorage/SelectReceipDetailInfo"');
    expect(view).toContain('crkId: $("#gridDJMainRecords").jqGrid(\'getRowData\', rowId).crkId, djlx: $("#gridDJMainRecords").jqGrid(\'getRowData\', rowId).djlx');
    expect(view).toContain('cellvalue === "" || cellvalue === null');
    expect(view).toContain('url: "/PharmacyDrugStorage/UpdateFph"');
    expect(view).toContain('crkmxId: crkmxId, fph: fph');
    expect(view).toContain('Bạn có chắc muốn đổi số hóa đơn thành " + fph + " không?');
    const vo = readInfra('ValueObjects/PharmacyDrugStorage/ReceiptQueryDetailVO.cs');
    for (const field of ['crkmxId', 'fph', 'yplbmc', 'ypmc', 'gg', 'sccj', 'dw', 'sl', 'pjze', 'ljze', 'zje', 'kl', 'jxcj', 'pc', 'ph', 'jj']) {
      expect(vo, field).toContain(`public `);
      expect(vo, field).toContain(` ${field} { get; set; }`);
    }
  });

  it('backend tối thiểu: API detail req.OrganizeId + SQL lọc tổ chức + UpdateFph guard gốc giữ nguyên', () => {
    const api = readApi('PharmacyDrugStorageController.cs');
    expect(api).toContain('_pharmacyDrugStorageDmnService.SelectReceipDetailInfo(req.crkId, req.djlx, req.OrganizeId)');
    expect(api).not.toContain('_pharmacyDrugStorageApp.SelectReceipDetailInfo(req.crkId, req.djlx)');
    expect(api).toContain('throw new FailedException("CrkId_is_empty");');
    expect(api).toContain('FailedCodeException("RECEIPTNO_IS_EMPTY")');
    expect(api).toContain('throw new FailedException("Số hóa đơn tối đa 50 ký tự");');
    expect(api).toContain('_sysMedicineStorageIOReceiptDetailRepo.UpdateFph(req.crkmxId, req.fph, req.OrganizeId)');
    const dmn = readInfra('PharmacyDrugStorage/PharmacyDrugStorageDmnService.cs');
    expect(dmn).toContain('where crkmx.crkId = @crkId and crkdj.OrganizeId = @Organizeid');
    expect(dmn).toContain("ISNULL(RTRIM(LTRIM(Fph)),'') Fph");
    const repo = readInfra('PharmacyDrugStorage/SysMedicineStorageIOReceiptDetailRepo.cs');
    expect(repo).toContain('if (dj.OrganizeId != organizeId) throw new FailedException("Chi tiết chứng từ không thuộc kho của bạn");');
    // Residual trung thực: repo vẫn không guard ghi đè/đã duyệt (shzt).
    expect(repo).not.toContain('shzt');
    const allow = readApp('src/lib/pds-parity-allowlist.ts');
    expect(allow).toContain("{ path: '/api/PharmacyDrugStorage/SelectReceiptMainInfo' },");
    expect(allow).toContain("{ path: '/api/PharmacyDrugStorage/SelectReceipDetailInfo' },");
    expect(allow).toContain("{ path: '/api/PharmacyDrugStorage/UpdateFph', write: true },");
  });
});
