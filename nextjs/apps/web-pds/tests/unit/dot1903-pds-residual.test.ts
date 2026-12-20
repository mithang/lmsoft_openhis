import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1903 (stacked dot-1898 7795b4ffb, base V2.2 544f734ca) —
 * verify-1898 PASS (tĩnh) xuất hiện trong vòng, kiểm tra lại
 * trước commit — không fix-forward bắt buộc. Residual align tiền màn duyệt:
 * colModel gốc PriceAdjustmentApproval (cùng endpoint
 * SelectMedicineAdjustPriceApprovalInfoList) pfj/lsj align 'left',
 * PriceAdjustmentHistory (SelectMedicineAdjustPriceHistoryInfoList)
 * pfj/lsj align 'left', PurchaseApproval lưới chính (cùng endpoint
 * GetPurchaseGridJson) zje 'Số tiền chứng từ' align 'left'; FE
 * trước align 'right' cả 5 — nay bỏ align (mặc định left) đúng
 * gốc. Lưới chi tiết PurchaseApproval zje 'Số lượng mua' center
 * là cột khác, không phải cột FE này. Thứ tự/nhãn/endpoint/rowKey/
 * filter/form giữ nguyên. Placeholder bao-cao/duoc-khoa/trang chủ/
 * thuoc-qua-han chờ parent chốt — giữ nguyên. fpzt/khang-sinh zt/
 * #106/gys/UpdateFph/lsze không đụng; money2 tổng portal giữ 23.
 * Khóa cũ cập nhật theo: dot1711 (pfj/lsj) + dot1495 (zje).
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (src: string, lit: string) => src.split(lit).length - 1;

describe('dot-1903 PDS align tiền màn duyệt đúng gốc', () => {
  it('gốc: pfj/lsj duyệt+lịch sử và zje duyệt-mua align left, cùng endpoint', () => {
    const approval = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/DrugStorage/PriceAdjustmentApproval.cshtml',
    );
    expect(approval).toContain(
      "{ label: 'Giá bán buôn mới', name: 'pfj', width: 110, align: 'left' }",
    );
    expect(approval).toContain(
      "{ label: 'Giá lẻ mới', name: 'lsj', width: 80, align: 'left' }",
    );
    expect(approval).toContain(
      "url: '/DrugStorage/SelectMedicineAdjustPriceApprovalInfoList'",
    );
    const history = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/DrugStorage/PriceAdjustmentHistory.cshtml',
    );
    expect(history).toContain(
      "{ label: 'Giá bán buôn mới', name: 'pfj', width: 110, align: 'left' }",
    );
    expect(history).toContain(
      "{ label: 'Giá lẻ mới', name: 'lsj', width: 100, align: 'left' }",
    );
    expect(history).toContain(
      'url: "/DrugStorage/SelectMedicineAdjustPriceHistoryInfoList"',
    );
    const purchase = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/OutOrInStoredManage/Views/Purchase/PurchaseApproval.cshtml',
    );
    expect(purchase).toContain(
      "{ label: 'Số tiền chứng từ', name: 'zje', width: 105, align: 'left' }",
    );
    // Cột chi tiết cùng key zje nhưng nhãn/align khác — phân biệt.
    expect(purchase).toContain(
      "{ label: 'Số lượng mua', name: 'zje', width: 90, align: 'center' }",
    );
    expect(purchase).toContain(
      'url: "/OutOrInStoredManage/Purchase/GetPurchaseGridJson"',
    );
  });

  it('FE: 5 cột bỏ align right, endpoint/rowKey/placeholder giữ', () => {
    const dg = readApp('src/app/duyet-gia/page.tsx');
    expect(count(dg, "{ key: 'pfj', header: 'Giá bán buôn mới' }")).toBe(2);
    expect(count(dg, "{ key: 'lsj', header: 'Giá lẻ mới' }")).toBe(2);
    expect(count(dg, "align: 'right'")).toBe(0);
    expect(dg).toContain(
      "listEndpoint: '/api/DrugStorage/SelectMedicineAdjustPriceApprovalInfoList', paged: true,",
    );
    expect(dg).toContain(
      "listEndpoint: '/api/DrugStorage/SelectMedicineAdjustPriceHistoryInfoList', paged: true,",
    );
    expect(dg).toContain("rowKey: 'ypCode',");
    expect(dg).toContain("rowKey: 'ypcode',");
    expect(count(dg, "searchPlaceholder: 'Mã thuốc/Phiên âm/Tên'")).toBe(2);
    const dm = readApp('src/app/duyet-mua-thuoc/page.tsx');
    expect(dm).toContain("{ key: 'zje', header: 'Số tiền chứng từ' },");
    expect(count(dm, "align: 'right'")).toBe(0);
    expect(dm).toContain(
      "listEndpoint: '/api/Purchase/GetPurchaseGridJson', paged: true,",
    );
    expect(dm).toContain("rowKey: 'cgId',");
  });

  it('placeholder chờ parent chốt giữ nguyên; khóa cũ không stale', () => {
    for (const rel of [
      'src/app/bao-cao/page.tsx',
      'src/app/duoc-khoa/page.tsx',
      'src/app/page.tsx',
      'src/app/thuoc-qua-han/page.tsx',
    ]) {
      expect(readApp(rel), rel).toContain("searchPlaceholder: 'Mã/tên thuốc'");
    }
    const dot1711 = readApp('tests/unit/dot1711-pds-residual.test.ts');
    expect(dot1711).not.toContain(
      "{ key: 'pfj', header: 'Giá bán buôn mới', align: 'right' }",
    );
    expect(dot1711).not.toContain(
      "{ key: 'lsj', header: 'Giá lẻ mới', align: 'right' }",
    );
    const dot1495 = readApp(
      'tests/unit/dot1495-pds-purchaseapproval-ddzt.test.ts',
    );
    expect(dot1495).not.toContain(
      "{ key: 'zje', header: 'Số tiền chứng từ', align: 'right' }",
    );
  });

  it('money2 tổng portal giữ 23', () => {
    let money2 = 0;
    const walk = (dir: string) => {
      for (const entry of readdirSync(join(process.cwd(), dir), {
        withFileTypes: true,
      })) {
        const rel = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(rel);
        else if (entry.name.endsWith('.tsx')) {
          money2 += count(readApp(rel), `format: 'money2'`);
        }
      }
    };
    walk('src/app');
    expect(money2).toBe(23);
  });
});
