import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1495: residual dot-1472 PurchaseApproval ddzt — màn duyệt riêng
 * /duyet-mua-thuoc đúng gốc, không gộp vào mua-thuoc (nhãn xung đột).
 * Gốc PurchaseApproval.cshtml: lọc Trạng thái duyệt 0 Tất cả/1 Chờ
 * duyệt (selected)/2 Đã duyệt/3 Đã hủy gửi GetPurchaseGridJson
 * { kssj, jssj, ddzt, yyjhdh, gysCode }; cột ddsj/ddlx (1 Mua thường
 * xuyên/2 Mua khẩn cấp)/yyjhdh/ddzt (1 Chờ duyệt/2 Đã duyệt/3 Đã
 * hủy)/jls/zje/ddbh (ô nhập khi trống)/gysName; DjshUpdate guard:
 * Duyệt ddzt=2 chỉ dòng Chờ duyệt, Thu hồi ddzt=1 chỉ dòng Đã duyệt,
 * Hủy bỏ ddzt=3 chỉ dòng Chờ duyệt, gửi { cgId: cgIds.join(), ddzt }.
 * API GridRequest/IdRequest ddzt int + PurchaseStateUpdate allowlist
 * write sẵn; repo bỏ lọc khi ddzt==0, máy trạng thái 1->2/1->3/2->1/
 * 2->3. ParityPanel filter numeric gửi số thay chuỗi "1" (không bind
 * int); filter cũ không khai numeric giữ chuỗi. mua-thuoc giữ nguyên
 * nhãn Index + Nghiệm thu 2->3, không gắn duyệt/thu hồi tại đó.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readApi = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers', rel), 'utf8');
const readWeb = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../Newtouch.HIS.PDS/Newtouch.PDS.Web', rel), 'utf8');
const readInfra = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure', rel), 'utf8');

describe('dot-1495 PDS PurchaseApproval ddzt (màn duyệt riêng)', () => {
  it('trang duyet-mua-thuoc: lọc ddzt mặc định Chờ duyệt, cột/nhãn gốc, rowKey cgId', () => {
    const page = readApp('src/app/duyet-mua-thuoc/page.tsx');
    expect(page).toContain('<h1 className="text-2xl font-bold text-slate-900">Duyệt chứng từ mua hàng</h1>');
    expect(page).toContain("listEndpoint: '/api/Purchase/GetPurchaseGridJson', paged: true,");
    // dot-1641: kssj/jssj filter date mặc định gốc thay listParams hardcode.
    expect(page).toContain("{ name: 'kssj', label: 'Thời gian đơn hàng từ', type: 'date', defaultValue: kssj }");
    expect(page).not.toContain("listParams: { kssj: '2020-01-01'");
    // dot-1653: ghim literal mới sau dot-1641 thêm kssj/jssj trước
    // ddzt (assert cũ filters mở đầu ngay ddzt đã stale, không nới).
    expect(page).toContain("{ name: 'jssj', label: 'Đến', type: 'date', defaultValue: jssj },");
    expect(page).toContain("          { name: 'ddzt', label: 'Trạng thái duyệt', numeric: true, defaultValue: '1', options: [");
    expect(page.indexOf("{ name: 'kssj'")).toBeLessThan(page.indexOf("{ name: 'jssj'"));
    expect(page.indexOf("{ name: 'jssj'")).toBeLessThan(page.indexOf("{ name: 'ddzt'"));
    expect(page).toContain("{ value: '0', label: 'Tất cả' }, { value: '1', label: 'Chờ duyệt' },");
    expect(page).toContain("{ value: '2', label: 'Đã duyệt' }, { value: '3', label: 'Đã hủy' },");
    for (const col of [
      "{ key: 'ddsj', header: 'Thời gian đơn hàng' }",
      "{ key: 'ddlx', header: 'Loại đơn hàng', labels: { '1': 'Mua thường xuyên', '2': 'Mua khẩn cấp' } }",
      "{ key: 'yyjhdh', header: 'Số kế hoạch mua hàng' }",
      "{ key: 'ddzt', header: 'Trạng thái đơn hàng', labels: { '1': 'Chờ duyệt', '2': 'Đã duyệt', '3': 'Đã hủy' } }",
      "{ key: 'jls', header: 'Số bản ghi chi tiết' }", // dot-1882: bỏ align center đúng gốc PurchaseApproval left
      "{ key: 'zje', header: 'Số tiền chứng từ' }", // dot-1903: bỏ align right đúng gốc PurchaseApproval left
      "{ key: 'ddbh', header: 'Số hóa đơn' }",
      "{ key: 'gysName', header: 'Nhà cung cấp' }",
      "rowKey: 'cgId',",
    ]) expect(page, col).toContain(col);
    // Không lẫn nhãn màn mua-thuoc/Index vào labels màn duyệt
    // (comment đầu file có nhắc nhãn Index để giải thích xung đột).
    expect(page).not.toContain("labels: { '1': 'Đã lưu', '2': 'Đã gửi báo cáo', '3': 'Đã nghiệm thu' }");
  });

  it('Duyệt 1->2 / Thu hồi 2->1 / Hủy 1->3 đúng guard gốc, payload {cgId,ddzt}, notice gốc', () => {
    const page = readApp('src/app/duyet-mua-thuoc/page.tsx');
    expect(page).toContain("{ endpoint: '/api/Purchase/PurchaseStateUpdate', label: 'Duyệt', keyParam: 'cgId', keyField: 'cgId',");
    expect(page).toContain("fixedParams: { ddzt: 2 }, when: { field: 'ddzt', values: ['1'] },");
    expect(page).toContain("notice: 'Phê duyệt hoàn tất!' }");
    expect(page).toContain("{ endpoint: '/api/Purchase/PurchaseStateUpdate', label: 'Thu hồi duyệt', keyParam: 'cgId', keyField: 'cgId',");
    expect(page).toContain("fixedParams: { ddzt: 1 }, when: { field: 'ddzt', values: ['2'] },");
    expect(page).toContain("notice: 'Thu hồi phê duyệt thành công!' }");
    expect(page).toContain("{ endpoint: '/api/Purchase/PurchaseStateUpdate', label: 'Hủy bỏ', keyParam: 'cgId', keyField: 'cgId',");
    expect(page).toContain("fixedParams: { ddzt: 3 }, when: { field: 'ddzt', values: ['1'] },");
    expect(page).toContain("notice: 'Chứng từ hủy bỏ hoàn tất!' }");
    // Bổ sung số hóa đơn chỉ khi ddbh trống như ô nhập gốc.
    expect(page).toContain("{ endpoint: '/api/Purchase/UpdateFph', label: 'Bổ sung số hóa đơn', keyParam: 'cgId', keyField: 'cgId',");
    expect(page).toContain("whenEmpty: 'ddbh',");

    const view = readWeb('Areas/OutOrInStoredManage/Views/Purchase/PurchaseApproval.cshtml');
    expect(view).toContain('ViewBag.Title = "Khoa dược - Duyệt chứng từ mua hàng";');
    expect(view).toContain('<option value="1" selected>Chờ duyệt</option>');
    expect(view).toContain("if (cellvalue == 1) return 'Chờ duyệt';");
    expect(view).toContain("else if (cellvalue == 2) return 'Đã duyệt';");
    expect(view).toContain("else if (cellvalue == 3) return 'Đã hủy';");
    expect(view).toContain("if (ddzt=='1' && rowData.ddzt != \"Đã duyệt\")");
    expect(view).toContain("if (ddzt == '2' && rowData.ddzt != \"Chờ duyệt\")");
    expect(view).toContain("if (ddzt == '3' && rowData.ddzt != \"Chờ duyệt\")");
    expect(view).toContain('data: { cgId: cgIds.join(), ddzt: ddzt }');
    expect(view).toContain('"Thu hồi phê duyệt thành công!"');
    expect(view).toContain('"Phê duyệt hoàn tất!"');
    expect(view).toContain('"Chứng từ hủy bỏ hoàn tất!"');
  });

  it('API/repo/allowlist: ddzt int, bỏ lọc khi 0, máy trạng thái chặn chuyển sai', () => {
    const api = readApi('PurchaseController.cs');
    expect(api).toContain('public int ddzt { get; set; }');
    expect(api).toContain('_purchaseRepo.PurchaseStateUpdate(req.cgId, req.ddzt, req.OrganizeId);');
    const repo = readInfra('PharmacyDrugStorage/PurchaseRepo.cs');
    expect(repo).toContain('if (ddzt != 0)');
    expect(repo).toContain('bool ok = (cur == 1 && (ddzt == 2 || ddzt == 3)) || (cur == 2 && (ddzt == 1 || ddzt == 3));');
    const allow = readApp('src/lib/pds-parity-allowlist.ts');
    expect(allow).toContain("{ path: '/api/Purchase/GetPurchaseGridJson' },");
    expect(allow).toContain("{ path: '/api/Purchase/PurchaseStateUpdate', write: true },");
    expect(allow).toContain("{ path: '/api/Purchase/UpdateFph', write: true },");
    const vo = readInfra('VO/PurchaseDetailVO.cs');
    for (const f of ['public string ddsj', 'public string ddlx', 'public string yyjhdh', 'public int jls', 'public int ddzt', 'public decimal? zje', 'public string ddbh', 'public string gysName']) {
      expect(vo, f).toContain(f);
    }
  });

  it('ParityPanel numeric filter gửi số; filter cũ giữ chuỗi; mua-thuoc nguyên nhãn Index', () => {
    const panel = readApp('src/components/ParityPanel.tsx');
    expect(panel).toContain('numeric?: boolean;');
    // dot-1653: ghim literal numeric mới sau dot-1630/1648 (rỗng gửi
    // null, có giá trị gửi Number; assert chuỗi numeric cũ stale).
    expect(panel).toContain("f?.numeric\n                ? value === ''\n                  ? null\n                  : Number(value)");
    expect(panel).toContain('const params: Record<string, unknown> = { ...(config.listParams ?? {}), ...fltParams };');
    expect(panel).not.toContain('...(config.listParams ?? {}), ...flt }');

    const mua = readApp('src/app/mua-thuoc/page.tsx');
    expect(mua).toContain("labels: { '1': 'Đã lưu', '2': 'Đã gửi báo cáo', '3': 'Đã nghiệm thu' }");
    expect(mua).toContain("fixedParams: { ddzt: 3 }, when: { field: 'ddzt', values: ['2'] },");
    expect(mua).not.toContain('fixedParams: { ddzt: 2 }');
    expect(mua).not.toContain('fixedParams: { ddzt: 1 }');
    expect(mua).toContain('/duyet-mua-thuoc (dot-1495)');
    expect(readApp('src/app/page.tsx')).toContain(
      "{ href: '/duyet-mua-thuoc', name: 'Duyệt chứng từ mua hàng'",
    );
  });
});
