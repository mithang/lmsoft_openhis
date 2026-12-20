import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1908 (stacked dot-1903 4beb12f45, base V2.2 544f734ca) —
 * verify-1903 PASS (tĩnh) xuất hiện trong vòng, kiểm tra lại
 * trước commit — không fix-forward bắt buộc. Rà align right còn lại đối chiếu colModel
 * gốc từng view/endpoint; chỉ sửa cột gốc left/center rõ ràng:
 * - chung-tu chi tiết (ReceiptApproval SelectReceipDetailInfo)
 *   sl/pjze/ljze/jj/zje/jxcj/kl left; lưới chính cùng view right giữ.
 * - mua-thuoc fphszje (BillView GetBillStoreGridJson) left.
 * - nhap-kho/tra-kho/tra-nha-cung-cap (ReceiptQueryV2
 *   SelectReceiptMainInfoV2) pjze/ljze/zje left, jxcj right giữ;
 *   cặp ljze/zje trùng tên align right ở nhãn khác không phải cột FE.
 * - thuoc-qua-han + trang chủ (ExpiredDrugsView ExpiredDrugsQuery)
 *   kcslStr/djslStr/jjze/lsze center (khối comment right cũ bỏ qua).
 * Giữ right đúng gốc: bao-cao Kcslstr, duoc-khoa, phat-noi-tru slStr,
 * xuat-kho slStr/lsjdjdw/lsze, ton-kho/chung-tu lsjdjdw. Không bằng
 * chứng colModel rõ (bao-cao phát thuốc là mẫu in, chuyen-kho/ton-kho
 * kcsl/kykc/pfj/lsj panel) thì giữ, không suy đoán. Placeholder chờ
 * parent, fpzt/zt/#106/gys/UpdateFph/lsze money2 giữ; money2 = 23.
 * Khóa cũ cập nhật literal: dot1319/dot1711/dot1724/dot1771/
 * dot1779/dot1787, không nới assert.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (src: string, lit: string) => src.split(lit).length - 1;

describe('dot-1908 PDS align right còn lại đúng gốc', () => {
  it('gốc: chi tiết chứng từ left, chính right; BillView/ReceiptQueryV2/Expired', () => {
    const approval = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDrugStorage/ReceiptApproval.cshtml',
    );
    expect(approval).toContain('url: "/PharmacyDrugStorage/SelectReceipDetailInfo"');
    for (const lit of [
      "{ label: 'Số lượng', name: 'sl', width: 55, align: 'left' }",
      "{ label: 'Số tiền giá bán buôn', name: 'pjze', width: 60, align: 'left', formatter: function (val) { return val.toFixed(2); }},",
      "{ label: 'Số tiền giá lẻ', name: 'ljze', width: 60, align: 'left', formatter: function (val) { return val.toFixed(2); }},",
      "{ label: 'Giá nhập', name: 'jj', width: 60, align: 'left', formatter: function (val) { return val.toFixed(2); } }",
      "{ label: 'Tổng số tiền giá nhập', name: 'zje', width: 60, align: 'left', formatter: function (val) { return val.toFixed(2); }},",
      "{ label: 'Chênh lệch nhập-xuất', name: 'jxcj', width: 60, align: 'left', formatter: function (val) { return val.toFixed(2); } },",
      "{ label: 'Tỷ lệ chiết khấu', name: 'kl', width: 50, align: 'left' }",
      // Lưới chính cùng view: right — phân biệt, FE chính giữ right.
      "{ label: 'Tiền giá bán buôn', name: 'pjze', width: 80, align: 'right', formatter: function (val) { return val.toFixed(2); }},",
    ]) expect(approval).toContain(lit);

    const bill = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/OutOrInStoredManage/Views/Purchase/BillView.cshtml',
    );
    expect(bill).toContain('url: "/OutOrInStoredManage/Purchase/GetBillStoreGridJson"');
    expect(bill).toContain(
      "{ label: 'Tổng số tiền hóa đơn bao gồm thuế', name: 'fphszje', width: 100, align: 'left' }",
    );

    const v2 = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDrugStorage/ReceiptQueryV2.cshtml',
    );
    expect(v2).toContain('url: "/PharmacyDrugStorage/SelectReceiptMainInfoV2?from=query"');
    for (const lit of [
      "{ label: 'Tiền giá bán buôn', name: 'pjze', width: 110, align: 'left', formatter: function (val) { return val.toFixed(2); } }",
      "{ label: 'Tiền giá lẻ', name: 'ljze', width: 80, align: 'left', formatter: function (val) { return val.toFixed(2); } }",
      "{ label: 'Tổng số tiền giá nhập', name: 'zje', width: 130, align: 'left', formatter: function (val) { return val.toFixed(2); } }",
      "{ label: 'Chênh lệch nhập-xuất', name: 'jxcj', width: 130, align: 'right', formatter: function (val) { return val.toFixed(2); } }",
    ]) expect(v2).toContain(lit);

    const expired = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/StorageManage/Views/DrugStockSearch/ExpiredDrugsView.cshtml',
    );
    expect(expired).toContain('url: "/StorageManage/DrugStockSearch/ExpiredDrugsQuery?r=" + Math.random()');
    for (const lit of [
      "{ label: 'Số lượng tồn kho', name: 'kcslStr', width: 110, align: 'center' }",
      "{ label: 'Số lượng đóng băng', name: 'djslStr', width: 125, align: 'center' }",
      "label: 'Tổng giá nhập', name: 'jjze', width: 90, align: 'center',",
      "label: 'Tổng giá lẻ', name: 'lsze', width: 80, align: 'center',",
    ]) expect(expired).toContain(lit);
  });

  it('FE: bỏ right cột left gốc, center cột quá hạn, right đúng gốc giữ', () => {
    const ct = readApp('src/app/chung-tu-nhap-xuat/page.tsx');
    for (const lit of [
      "{ key: 'sl', header: 'Số lượng' }",
      "{ key: 'pjze', header: 'Số tiền giá bán buôn', format: 'money2' }",
      "{ key: 'ljze', header: 'Số tiền giá lẻ', format: 'money2' }",
      "{ key: 'jj', header: 'Giá nhập', format: 'money2' }",
      "{ key: 'kl', header: 'Tỷ lệ chiết khấu' }",
      // Chính giữ right (zje/jxcj trùng literal chính+chi tiết: mỗi
      // literal right còn đúng 1 lần ở lưới chính).
      "{ key: 'pjze', header: 'Tiền giá bán buôn', align: 'right', format: 'money2' }",
    ]) expect(ct).toContain(lit);
    expect(count(ct, "{ key: 'zje', header: 'Tổng số tiền giá nhập', align: 'right', format: 'money2' }")).toBe(1);
    expect(count(ct, "{ key: 'zje', header: 'Tổng số tiền giá nhập', format: 'money2' }")).toBe(1);
    expect(count(ct, "{ key: 'jxcj', header: 'Chênh lệch nhập-xuất', align: 'right', format: 'money2' }")).toBe(1);
    expect(count(ct, "{ key: 'jxcj', header: 'Chênh lệch nhập-xuất', format: 'money2' }")).toBe(1);
    expect(ct).toContain("endpoint: '/api/PharmacyDrugStorage/SelectReceipDetailInfo'");

    const mt = readApp('src/app/mua-thuoc/page.tsx');
    expect(mt).toContain("{ key: 'fphszje', header: 'Tổng số tiền hóa đơn bao gồm thuế' }");
    expect(mt).toContain("listEndpoint: '/api/Purchase/GetBillStoreGridJson', paged: true,");

    for (const page of ['nhap-kho', 'tra-kho', 'tra-nha-cung-cap']) {
      const src = readApp(`src/app/${page}/page.tsx`);
      for (const lit of [
        "{ key: 'pjze', header: 'Tiền giá bán buôn', format: 'money2' }",
        "{ key: 'ljze', header: 'Tiền giá lẻ', format: 'money2' }",
        "{ key: 'zje', header: 'Tổng số tiền giá nhập', format: 'money2' }",
        "{ key: 'jxcj', header: 'Chênh lệch nhập-xuất', align: 'right', format: 'money2' }",
        "listEndpoint: '/api/PharmacyDrugStorage/SelectReceiptMainInfoV2'",
      ]) expect(src, page).toContain(lit);
      expect(count(src, "align: 'right'"), page).toBe(1);
    }

    const qh = readApp('src/app/thuoc-qua-han/page.tsx');
    for (const lit of [
      "{ key: 'kcslStr', header: 'Số lượng tồn kho', align: 'center' }",
      "{ key: 'djslStr', header: 'Số lượng đóng băng', align: 'center' }",
      "{ key: 'jjze', header: 'Tổng giá nhập', align: 'center', format: 'money2' }",
      "{ key: 'lsze', header: 'Tổng giá lẻ', align: 'center', format: 'money2' }",
      "listEndpoint: '/api/DrugStockSearch/ExpiredDrugsQuery', paged: true,",
      "searchPlaceholder: 'Mã/tên thuốc'",
    ]) expect(qh).toContain(lit);
    expect(count(qh, "align: 'right'")).toBe(0);

    const home = readApp('src/app/page.tsx');
    expect(home).toContain("{ key: 'kcslStr', header: 'Số lượng tồn kho', align: 'center' }");
    expect(home).toContain("searchPlaceholder: 'Mã/tên thuốc'");
  });

  it('khóa cũ không stale; money2 tổng portal giữ 23', () => {
    const stale: Array<[string, string]> = [
      ['tests/unit/dot1319-pds-bill-yqbm.test.ts', "{ key: 'fphszje', header: 'Tổng số tiền hóa đơn bao gồm thuế', align: 'right' }"],
      ['tests/unit/dot1711-pds-residual.test.ts', "{ key: 'kcslStr', header: 'Số lượng tồn kho', align: 'right' }"],
      ['tests/unit/dot1724-pds-residual.test.ts', "{ key: 'kcslStr', header: 'Số lượng tồn kho', align: 'right' }"],
      ['tests/unit/dot1779-pds-residual.test.ts', "align: 'right'"],
      ['tests/unit/dot1787-pds-residual.test.ts', "{ key: 'kl', header: 'Tỷ lệ chiết khấu', align: 'right' }"],
    ];
    for (const [rel, lit] of stale) expect(readApp(rel), rel).not.toContain(lit);

    let money2 = 0;
    const walk = (dir: string) => {
      for (const entry of readdirSync(join(process.cwd(), dir), { withFileTypes: true })) {
        const rel = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(rel);
        else if (entry.name.endsWith('.tsx')) money2 += count(readApp(rel), `format: 'money2'`);
      }
    };
    walk('src/app');
    expect(money2).toBe(23);
  });
});
