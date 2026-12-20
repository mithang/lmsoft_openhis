import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1648 (stacked dot-1641): residual chắc chắn web-pds — 3 panel
 * SelectReceiptMainInfoV2 (nhap-kho/tra-kho/tra-nha-cung-cap) còn
 * hardcode listParams qsrj/jsrj 2020-2030 và thiếu filter gốc
 * ReceiptQueryV2 (ddlSHZT/txtStartDate/txtEndDate/txtFPH/txtPDH/
 * ddlDJLX/selgys). Nay qsrj/jsrj là filter date sửa được (mặc định
 * giữ khoảng rộng 2020-2030 như mua-thuoc dot-1622, jsrj endOfDay vì
 * SQL Czsj BETWEEN, không clearable vì '' vỡ bind DateTime?), shzt
 * Tất cả/0..3 (EnumDjShzt), djlx Tất cả/1..6 numeric (EnumDanJuLX,
 * rỗng gửi null qua ParityPanel — '' vỡ bind int?, 0 lọc rỗng), fph
 * text (SQL crkmx.fph LIKE). Cột shzt bổ sung như lưới gốc.
 * Residual: gys multiselect gốc chưa gắn (MedicineSupplierList chỉ có
 * ở PDS Web, chưa có API/allowlist); mặc định shzt/ngày của gốc
 * ReceiptQueryV2 (0/hôm nay) không áp vì 3 trang này không phải màn
 * tra cứu đó. Không đụng token #106, Shell, HO71.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

const PAGES = ['nhap-kho', 'tra-kho', 'tra-nha-cung-cap'];

describe('dot-1648 PDS residual filter ReceiptQueryV2 cho 3 panel V2', () => {
  it.each(PAGES)('%s bỏ listParams ngày hardcode, có filter qsrj/jsrj/shzt/djlx/fph', (slug) => {
    const page = readApp(`src/app/${slug}/page.tsx`);
    expect(page).toContain("listEndpoint: '/api/PharmacyDrugStorage/SelectReceiptMainInfoV2'");
    expect(page).toContain("listParams: { from: 'query' },");
    expect(page).not.toContain("listParams: { qsrj: '2020-01-01'");
    expect(page).toContain(
      "{ name: 'qsrj', label: 'Từ ngày', type: 'date', defaultValue: '2020-01-01' }",
    );
    expect(page).toContain(
      "{ name: 'jsrj', label: 'Đến ngày', type: 'date', endOfDay: true, defaultValue: '2030-01-01' }",
    );
    expect(page).toContain("{ name: 'shzt', label: 'Trạng thái duyệt', defaultValue: '', options: [");
    expect(page).toContain("{ value: '', label: 'Tất cả' }, { value: '0', label: 'Chưa duyệt' },");
    expect(page).toContain(
      "{ name: 'djlx', label: 'Loại chứng từ', numeric: true, defaultValue: '', options: [",
    );
    expect(page).toContain("{ value: '1', label: 'Nhập kho thuốc' }");
    expect(page).toContain("{ value: '6', label: 'Phát thuốc cho khoa' }");
    expect(page).toContain("{ name: 'fph', label: 'Số hóa đơn', type: 'text', placeholder: 'Số hóa đơn' }");
    expect(page).toContain("searchPlaceholder: 'Số chứng từ', searchParam: 'pdh'");
    expect(page).toContain(
      "{ key: 'shzt', header: 'Trạng thái duyệt', labels: { '0': 'Chưa duyệt', '1': 'Đã đạt', '2': 'Không đạt', '3': 'Đã hủy' } }",
    );
  });

  it('ParityPanel filter numeric rỗng gửi null, không gửi chuỗi rỗng', () => {
    const panel = readApp('src/components/ParityPanel.tsx');
    expect(panel).toContain('f?.numeric');
    expect(panel).toContain("value === ''");
    expect(panel).toContain('? null');
    expect(panel).not.toContain("f?.numeric && value !== ''");
  });

  it('gốc ReceiptQueryV2/API/SQL khớp param đã gắn', () => {
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDrugStorage/ReceiptQueryV2.cshtml',
    );
    expect(view).toContain('id="txtStartDate"');
    expect(view).toContain('id="txtEndDate"');
    expect(view).toContain('id="txtFPH"');
    // dot-1653: ghim đúng literal gốc DropDownList (assert cũ
    // id="ddlDJLX"/id="ddlSHZT" tự đỏ — view gốc không có id= đó,
    // Html.DropDownList tự sinh id từ tên; không nới guard).
    expect(view).toContain(
      '@Html.DropDownList("ddlDJLX", EnumDanJuLX.yaopinruku.ToSomeDescSelectList(String.Join(",", djlxItemStrs)), "Tất cả", new { @class = "form-control" })',
    );
    expect(view).toContain(
      '@Html.DropDownList("ddlSHZT", EnumDjShzt.WaitingApprove.ToDescSelectList(), "Tất cả", new { @class = "form-control" })',
    );
    const api = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/PharmacyDrugStorageController.cs',
    );
    expect(api).toContain('public DateTime? qsrj { get; set; }');
    expect(api).toContain('public int? djlx { get; set; }');
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/PharmacyDrugStorageDmnService.cs',
    );
    expect(svc).toContain('crkdj.Czsj BETWEEN @startTime and @endTime');
    expect(svc).toContain("crkmx.fph like '%'+@fph+'%'");
    expect(svc).toContain('crkdj.shzt = @shzt');
  });
});
