import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1917 (stacked dot-1908 1e42630e5, base V2.2 544f734ca) —
 * verify-1908 PASS (tĩnh) xuất hiện trong vòng, kiểm tra lại trước
 * commit — không fix-forward bắt buộc. Đóng ghi nhận dot-1908 +
 * rà align left/center còn lại từng view gốc, chỉ sửa lệch chắc chắn:
 * - chuyen-kho slStr center (Transfer/Apply DrugStockSearch).
 * - thuoc-qua-han yxq/ph/pc/jjdjdw/lsjdjdw center + trang chủ
 *   ph/yxq center (ExpiredDrugsView ExpiredDrugsQuery).
 * - duoc-khoa chi tiết ph/pc/yxq center (StockQuery
 *   SelectStockDetail); phat-noi-tru pcmc center (DispenseIndex
 *   lưới chi tiết GetDispenseDrugDetail, cùng lưới slStr right).
 * - ton-kho + chung-tu panel DrugAndStockSearchByPage slStr right
 *   (StockQuery StorageManage lưới chính; PurchasePlan cùng
 *   endpoint center là lưới kế hoạch mua khác, dw/kcsl/kykc không
 *   có trong lưới chính StockQuery nên giữ nguyên).
 * Rà giữ nguyên: chung-tu/nhap/tra left đúng ReceiptApproval/
 * ReceiptQueryV2 (ReceiptQuery/Approval center là view khác),
 * don-hang/duyet-mua/mua-thuoc left đúng ApplyOutStock/
 * PurchaseApproval/Purchase-Index (Query/PurchaseView center là
 * view khác), danh-muc/kho-duoc GetGridJson phân biệt controller,
 * kiem-ke/thuoc-sap/duyet-gia/tu-dien/khang-sinh/quay-thuoc/
 * linh-thuoc/cap-phat/xuat-kho left/center đúng gốc. Placeholder
 * 4 chỗ, fpzt/khang-sinh zt/#106/gys/UpdateFph/lsze money2 giữ;
 * money2 = 23. Khóa cũ cập nhật literal: dot1347/dot1711/
 * dot1724/dot1779/dot1787/dot1820, không nới assert.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (src: string, lit: string) => src.split(lit).length - 1;

describe('dot-1917 PDS align left/center còn lại đúng gốc', () => {
  it('gốc: Transfer/Apply, ExpiredDrugsView, StockQuery x2, DispenseIndex', () => {
    const apply = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/OutOrInStoredManage/Views/Transfer/Apply.cshtml',
    );
    expect(apply).toContain('url: "DrugStockSearch"');
    expect(apply).toContain(
      "{ label: 'Tồn kho', name: 'slStr', width: 90, align: 'center' }",
    );

    const expired = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/StorageManage/Views/DrugStockSearch/ExpiredDrugsView.cshtml',
    );
    expect(expired).toContain(
      'url: "/StorageManage/DrugStockSearch/ExpiredDrugsQuery?r=" + Math.random()',
    );
    for (const lit of [
      "label: 'Hạn sử dụng', name: 'yxq', width: 80, align: 'center',",
      "{ label: 'Số lô', name: 'ph', width: 94, align: 'center' }",
      "{ label: 'Lô', name: 'pc', width: 100, align: 'center' }",
      "{ label: 'Đơn vị giá nhập', name: 'jjdjdw', width: 100, align: 'center' }",
      "{ label: 'Đơn giá lẻ', name: 'lsjdjdw', width: 100, align: 'center' }",
    ]) expect(expired).toContain(lit);

    const detail = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDrugStorage/StockQuery.cshtml',
    );
    expect(detail).toContain("url: '/PharmacyDrugStorage/SelectStockDetail'");
    for (const lit of [
      "{ label: 'Số lô', name: 'ph', width: 110, align: 'center' }",
      "{ label: 'Lô', name: 'pc', width: 110, align: 'center' }",
      "{ label: 'Hạn sử dụng', name: 'yxq', width: 70, align: 'center' }",
    ]) expect(detail).toContain(lit);

    const dispense = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/HospitalizationPharmacy/DispenseIndex.cshtml',
    );
    expect(dispense).toContain("url: '/HospitalizationPharmacy/GetDispenseDrugDetail'");
    expect(dispense).toContain(
      "{ label: 'Tần suất', name: 'pcmc', width: 50, align: 'center' }",
    );

    const stock = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/StorageManage/Views/DrugStockSearch/StockQuery.cshtml',
    );
    expect(stock).toContain(
      'url: "/StorageManage/DrugStockSearch/DrugAndStockSearchByPage"',
    );
    expect(stock).toContain(
      "{ label: 'Số lượng tồn kho', name: 'slStr', width: 110, align: 'right' }",
    );
  });

  it('FE: center/right đúng gốc, placeholder giữ nguyên', () => {
    const chuyen = readApp('src/app/chuyen-kho/page.tsx');
    expect(chuyen).toContain(
      "{ key: 'slStr', header: 'Tồn quy đổi', align: 'center' }",
    );
    expect(chuyen).toContain("endpoint: '/api/OutOrInStored/DrugStockSearch'");

    const qh = readApp('src/app/thuoc-qua-han/page.tsx');
    for (const lit of [
      "{ key: 'yxq', header: 'Hạn sử dụng', align: 'center' }",
      "{ key: 'ph', header: 'Số lô', align: 'center' }",
      "{ key: 'pc', header: 'Lô', align: 'center' }",
      "{ key: 'jjdjdw', header: 'Đơn vị giá nhập', align: 'center' }",
      "{ key: 'lsjdjdw', header: 'Đơn giá lẻ', align: 'center' }",
      "listEndpoint: '/api/DrugStockSearch/ExpiredDrugsQuery', paged: true,",
      "searchPlaceholder: 'Mã/tên thuốc'",
    ]) expect(qh).toContain(lit);
    expect(count(qh, "align: 'center'")).toBe(9);

    const home = readApp('src/app/page.tsx');
    for (const lit of [
      "{ key: 'ph', header: 'Số lô', align: 'center' }",
      "{ key: 'yxq', header: 'Hạn sử dụng', align: 'center' }",
      "searchPlaceholder: 'Mã/tên thuốc'",
    ]) expect(home).toContain(lit);

    const duoc = readApp('src/app/duoc-khoa/page.tsx');
    for (const lit of [
      "{ key: 'ph', header: 'Số lô', align: 'center' }",
      "{ key: 'pc', header: 'Lô', align: 'center' }",
      "{ key: 'yxq', header: 'Hạn sử dụng', align: 'center' }",
      "endpoint: '/api/PharmacyDrugStorage/SelectStockDetail'",
      "searchPlaceholder: 'Mã/tên thuốc'",
    ]) expect(duoc).toContain(lit);

    const phat = readApp('src/app/phat-thuoc-noi-tru/page.tsx');
    expect(phat).toContain("{ key: 'pcmc', header: 'Tần suất', align: 'center' }");
    expect(phat).toContain(
      "listEndpoint: '/api/HospitalizationPharmacy/DispensePatientInfoQuery'",
    );

    for (const page of ['ton-kho', 'chung-tu-nhap-xuat']) {
      const src = readApp(`src/app/${page}/page.tsx`);
      expect(src, page).toContain(
        "{ key: 'slStr', header: 'Tồn quy đổi', align: 'right' }",
      );
      expect(src, page).toContain(
        "listEndpoint: '/api/DrugStockSearch/DrugAndStockSearchByPage', paged: true,",
      );
      // dw không có trong lưới chính StockQuery — giữ left.
      expect(src, page).toContain("{ key: 'dw', header: 'Đơn vị' }");
    }
  });

  it('khóa cũ không stale; money2 tổng portal giữ 23', () => {
    const stale: Array<[string, string]> = [
      ['tests/unit/dot1347-pds-notes-vi.test.ts', '"{ key: \'slStr\', header: \'Tồn quy đổi\' }"'],
      ['tests/unit/dot1820-pds-residual.test.ts', '"{ key: \'slStr\', header: \'Tồn quy đổi\' }"'],
      ['tests/unit/dot1724-pds-residual.test.ts', '"{ key: \'ph\', header: \'Số lô\' }"'],
      ['tests/unit/dot1779-pds-residual.test.ts', '"{ key: \'pc\', header: \'Lô\' }"'],
      ['tests/unit/dot1779-pds-residual.test.ts', '"{ key: \'lsjdjdw\', header: \'Đơn giá lẻ\' }"'],
      ['tests/unit/dot1787-pds-residual.test.ts', '"{ key: \'jjdjdw\', header: \'Đơn vị giá nhập\' }"'],
    ];
    for (const [rel, lit] of stale) expect(readApp(rel), rel).not.toContain(lit);
    // dot1711: yxq thuoc-sap-het-han left đúng ExpiredDateManage giữ.
    const d1711 = readApp('tests/unit/dot1711-pds-residual.test.ts');
    expect(d1711).toContain(
      'expect(sh).toContain("{ key: \'yxq\', header: \'Hạn sử dụng\' }");',
    );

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
