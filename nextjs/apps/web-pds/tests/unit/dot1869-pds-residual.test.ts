import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1869 (stacked dot-1864 9f64f1de2, base V2.2 544f734ca) —
 * residual align/nhãn trạng thái còn sót (gợi ý residual dot-1864:
 * ffzt/ddzt center, bao-cao zt header 'Trạng thái'):
 * (1) ffzt: gốc ApplyDelivery/Warehousing/ApplyOutStock/
 * RequisitionSearchIndex đều align 'left' nhưng FE cap-phat-khoa/
 * chuyen-kho/don-hang/linh-thuoc 'center' -> bỏ align (mặc định
 * left), header/labels giữ nguyên từng màn.
 * (2) ddzt: gốc Purchase/Index + PurchaseApproval align 'left'
 * nhưng FE mua-thuoc/duyet-mua-thuoc 'center' -> bỏ align, nhãn
 * riêng từng màn giữ nguyên. fpzt panel hóa đơn mua-thuoc giữ
 * nguyên: cột gốc BillView bị comment (label 'Trạng thái hóa đơn')
 * nên header/align hiện tại chờ parent quyết, không tự sửa.
 * (3) bao-cao zt panel phân loại thuốc: gốc
 * SysMedicineClassification/Index label "Hiệu lực" align "left"
 * nhưng FE header 'Trạng thái' align 'center' -> header 'Hiệu
 * lực', bỏ align; labels Hiệu lực/Không hiệu lực giữ nguyên.
 * Thứ tự/endpoint/rowKey/form giữ nguyên, money2 tổng portal giữ
 * 23. Khóa cũ cập nhật theo: dot1385 (ffzt x4), dot1495 (ddzt
 * duyệt). Fix-forward bắt buộc verify-1864 CONDITIONAL PASS:
 * dot1812:101 placeholder thuoc-sap-het-han 'Mã/tên thuốc' ->
 * 'Tên thuốc/Mã' (khóa sót của dot-1864, assertion chắc chắn
 * FAIL); rà toàn bộ unit test không còn khóa stale placeholder/
 * align ffzt/ddzt/nhãn zt (hit còn lại là not.toContain hoặc
 * trang khác inputCode/srm còn thật). Không đụng Shell/HO71/#106/gys/Shell1495/lsze-money2/
 * UpdateFph/LastModifier-backend/shzt-ngày mặc định.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (src: string, lit: string) => src.split(lit).length - 1;

describe('dot-1869 PDS align ffzt/ddzt + nhãn zt bao-cao đúng gốc', () => {
  it('gốc: ffzt left x4 view, ddzt left Purchase/Index+Approval, zt phân loại Hiệu lực left', () => {
    const ffztViews: Array<[string, string]> = [
      [
        'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/DrugStorage/ApplyDelivery.cshtml',
        "label: 'Trạng thái phát thuốc', name: 'ffzt', width: 50, align: 'left',",
      ],
      [
        'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/OutOrInStoredManage/Views/Transfer/Warehousing.cshtml',
        "label: 'Trạng thái phát thuốc', name: 'ffzt', width: 50, align: 'left',",
      ],
      [
        'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/BillManage/Views/ApplyBill/ApplyOutStock.cshtml',
        "label: 'Trạng thái phát thuốc', name: 'ffzt', width: 130, align: 'left',",
      ],
      [
        'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/Pharmacy/RequisitionSearchIndex.cshtml',
        "label: 'Trạng thái phát thuốc', name: 'ffzt', width: 130, align: 'left',",
      ],
    ];
    for (const [rel, lit] of ffztViews) expect(readRepo(rel)).toContain(lit);
    expect(
      readRepo(
        'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/OutOrInStoredManage/Views/Purchase/Index.cshtml',
      ),
    ).toContain(
      "label: 'Trạng thái đơn hàng', name: 'ddzt', width: 120, align: 'left',",
    );
    expect(
      readRepo(
        'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/OutOrInStoredManage/Views/Purchase/PurchaseApproval.cshtml',
      ),
    ).toContain(
      "label: 'Trạng thái đơn hàng', name: 'ddzt', width: 125, align: 'left',",
    );
    expect(
      readRepo(
        'Newtouch.HIS.Base/Newtouch.HIS.Base.Web/Views/SysMedicineClassification/Index.cshtml',
      ),
    ).toContain('{ label: "Hiệu lực", name: "zt", width: 60, align: "left",');
    // fpzt gốc BillView bị comment — căn cứ giữ nguyên chờ parent.
    expect(
      readRepo(
        'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/OutOrInStoredManage/Views/Purchase/BillView.cshtml',
      ),
    ).toContain("// label: 'Trạng thái hóa đơn', name: 'fpzt', width: 100, align: 'left',");
  });

  it('FE ffzt 4 trang: không align, header/labels/endpoint/rowKey giữ', () => {
    const cases: Array<[string, string, string]> = [
      [
        'src/app/cap-phat-khoa/page.tsx',
        "{ key: 'ffzt', header: 'Trạng thái phát thuốc', labels: { '0': 'Chưa phát', '1': 'Đã phát một phần', '2': 'Đã phát toàn bộ', '3': 'Đã kết thúc' } }",
        "listEndpoint: '/api/DrugStorage/RequestInfo', paged: true,",
      ],
      [
        'src/app/chuyen-kho/page.tsx',
        "{ key: 'ffzt', header: 'Trạng thái phát thuốc', labels: { '0': 'Chưa nhập kho', '1': 'Nhập kho một phần', '2': 'Đã nhập kho', '3': 'Đã kết thúc' } }",
        "listEndpoint: '/api/OutOrInStored/RequestInfo', paged: true,",
      ],
      [
        'src/app/don-hang/page.tsx',
        "{ key: 'ffzt', header: 'Trạng thái phát thuốc', labels: { '0': 'Chưa phát', '1': 'Đã phát một phần', '2': 'Đã phát hết', '3': 'Đã kết thúc' } }",
        "listEndpoint: '/api/Bill/ApplyMainInfoSearch', paged: true,",
      ],
      [
        'src/app/linh-thuoc/page.tsx',
        "{ key: 'ffzt', header: 'Trạng thái phát thuốc', labels: { '0': 'Chưa phát', '1': 'Đã phát một phần', '2': 'Đã phát toàn bộ', '3': 'Đã kết thúc' } }",
        "listEndpoint: '/api/Pharmacy/RequisitionGridJson', paged: true,",
      ],
    ];
    for (const [rel, col, endpoint] of cases) {
      const page = readApp(rel);
      expect(page).toContain(col);
      expect(page).not.toContain("{ key: 'ffzt', header: 'Trạng thái phát thuốc', align:");
      expect(page).toContain(endpoint);
      expect(page).toContain("rowKey: 'sldId'");
    }
  });

  it('FE ddzt mua/duyệt: không align, nhãn riêng từng màn + fpzt giữ nguyên', () => {
    const mua = readApp('src/app/mua-thuoc/page.tsx');
    expect(mua).toContain(
      "{ key: 'ddzt', header: 'Trạng thái đơn hàng', labels: { '1': 'Đã lưu', '2': 'Đã gửi báo cáo', '3': 'Đã nghiệm thu' } }",
    );
    expect(mua).toContain(
      "{ key: 'fpzt', header: 'Trạng thái nhập kho', align: 'center', labels: { '0': 'Chưa nhập kho', '1': 'Đã nhập kho' } }",
    );
    expect(mua).toContain("listEndpoint: '/api/Purchase/GetPurchaseGridJson', paged: true,");
    expect(mua).toContain("rowKey: 'cgId'");
    const duyet = readApp('src/app/duyet-mua-thuoc/page.tsx');
    expect(duyet).toContain(
      "{ key: 'ddzt', header: 'Trạng thái đơn hàng', labels: { '1': 'Chờ duyệt', '2': 'Đã duyệt', '3': 'Đã hủy' } }",
    );
    expect(duyet).not.toContain("{ key: 'ddzt', header: 'Trạng thái đơn hàng', align:");
    expect(duyet).toContain("rowKey: 'cgId'");
  });

  it('FE bao-cao: zt header Hiệu lực không align, labels/endpoint giữ, 0 money2', () => {
    const bc = readApp('src/app/bao-cao/page.tsx');
    expect(bc).toContain(
      "{ key: 'zt', header: 'Hiệu lực', labels: { '1': 'Hiệu lực', '0': 'Không hiệu lực' } }",
    );
    expect(bc).not.toContain("{ key: 'zt', header: 'Trạng thái'");
    expect(bc).toContain("endpoint: '/api/ReportManage/GetMedicineClassification'");
    expect(bc).not.toContain(`format: 'money2'`);
  });

  it('fix-forward verify-1864: khóa dot1812 placeholder Tên thuốc/Mã, không còn stale', () => {
    const lock = readApp('tests/unit/dot1812-pds-residual.test.ts');
    expect(lock).toContain("expect(page).toContain(`searchPlaceholder: 'Tên thuốc/Mã'`);");
    expect(lock).not.toContain("searchPlaceholder: 'Mã/tên thuốc'");
    const sh = readApp('src/app/thuoc-sap-het-han/page.tsx');
    expect(sh).toContain("searchPlaceholder: 'Tên thuốc/Mã',");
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
