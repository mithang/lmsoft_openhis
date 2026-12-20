import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1882 (stacked dot-1869 838ac7021, base V2.2 544f734ca) —
 * residual align/placeholder còn sót sau dot-1869 (ffzt/ddzt/zt):
 * (1) duyet-gia shzt: gốc PriceAdjustmentApproval colModel align
 * 'left' nhưng FE 'center' -> bỏ align (mặc định left), header giữ.
 * (2) duyet-gia placeholder cả 2 panel duyệt + lịch sử: gốc
 * txtINPUTCODE PriceAdjustmentApproval/History 'Mã thuốc Pinyin
 * Tên', SQL inputCode LIKE ypCode/ypmc/spm/py, nhưng FE 'Mã/tên
 * thuốc' thiếu Pinyin -> 'Mã thuốc/Pinyin/Tên' đúng thứ tự/phạm vi
 * gốc, searchParam inputCode giữ nguyên.
 * (3) duyet-mua-thuoc jls: gốc PurchaseApproval + Purchase/Index
 * colModel align 'left' nhưng FE 'center' -> bỏ align, header giữ.
 * fpzt mua-thuoc giữ nguyên (cột gốc BillView bị comment, parent
 * quyết dot-1869); pfj/lsj align right giữ nguyên (ngoài nhóm này).
 * Thứ tự/endpoint/rowKey/form giữ nguyên, money2 tổng portal giữ
 * 23. Khóa cũ cập nhật theo: dot1495 (jls). Verify-1869 PASS
 * (xuất hiện trong vòng này), không fix-forward bắt buộc; mục
 * (1) là residual 6.1 của verify-1869, fpzt/khang-sinh zt chờ
 * parent quyết nên không đụng.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (src: string, lit: string) => src.split(lit).length - 1;

describe('dot-1882 PDS align shzt/jls + placeholder duyet-gia đúng gốc', () => {
  it('gốc: shzt left + placeholder Mã thuốc Pinyin Tên x2, jls left x2, SQL inputCode có py', () => {
    const approval = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/DrugStorage/PriceAdjustmentApproval.cshtml',
    );
    expect(approval).toContain(
      'placeholder="Mã thuốc Pinyin Tên"',
    );
    expect(approval).toContain(
      '{ label: "Trạng thái duyệt", name: "shzt", width: 100, align: \'left\' }',
    );
    expect(
      readRepo(
        'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/DrugStorage/PriceAdjustmentHistory.cshtml',
      ),
    ).toContain('placeholder="Mã thuốc Pinyin Tên"');
    expect(
      readRepo(
        'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/OutOrInStoredManage/Views/Purchase/PurchaseApproval.cshtml',
      ),
    ).toContain(
      "{ label: 'Số bản ghi chi tiết', name: 'jls', width: 110, align: 'left' }",
    );
    expect(
      readRepo(
        'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/OutOrInStoredManage/Views/Purchase/Index.cshtml',
      ),
    ).toContain(
      "{ label: 'Số bản ghi chi tiết', name: 'jls', width: 120, align: 'left' }",
    );
    const sql = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/DrugStorage/DrugStorageDmnService.cs',
    );
    expect(
      count(
        sql,
        'yp.ypCode like @inputCode or yp.ypmc like @inputCode or yp.spm like @inputCode or yp.py like @inputCode',
      ),
    ).toBeGreaterThanOrEqual(2);
  });

  it('FE duyet-gia: shzt không align, placeholder Mã thuốc/Pinyin/Tên x2, endpoint/rowKey giữ', () => {
    const page = readApp('src/app/duyet-gia/page.tsx');
    expect(page).toContain("{ key: 'shzt', header: 'Trạng thái duyệt' }");
    expect(page).not.toContain(
      "{ key: 'shzt', header: 'Trạng thái duyệt', align:",
    );
    expect(
      count(
        page,
        "searchPlaceholder: 'Mã thuốc/Phiên âm/Tên', searchParam: 'inputCode'",
      ),
    ).toBe(2);
    expect(page).not.toContain("searchPlaceholder: 'Mã/tên thuốc'");
    expect(page).toContain(
      "listEndpoint: '/api/DrugStorage/SelectMedicineAdjustPriceApprovalInfoList', paged: true,",
    );
    expect(page).toContain(
      "listEndpoint: '/api/DrugStorage/SelectMedicineAdjustPriceHistoryInfoList', paged: true,",
    );
    expect(page).toContain("rowKey: 'ypCode'");
    expect(page).toContain("rowKey: 'ypcode'");
    // dot-1990: dot-1903 đã bỏ align 'right' pfj/lsj cả duyệt+lịch sử
    // (colModel gốc align 'left') nên không còn align right nào.
    expect(count(page, "align: 'right'")).toBe(0);
  });

  it('FE duyet-mua-thuoc: jls không align, ddzt/rowKey giữ; fpzt mua-thuoc giữ nguyên', () => {
    const duyet = readApp('src/app/duyet-mua-thuoc/page.tsx');
    expect(duyet).toContain(
      "{ key: 'jls', header: 'Số bản ghi chi tiết' }",
    );
    expect(duyet).not.toContain("{ key: 'jls', header: 'Số bản ghi chi tiết', align:");
    expect(duyet).toContain(
      "{ key: 'ddzt', header: 'Trạng thái đơn hàng', labels: { '1': 'Chờ duyệt', '2': 'Đã duyệt', '3': 'Đã hủy' } }",
    );
    expect(duyet).toContain("rowKey: 'cgId'");
    const mua = readApp('src/app/mua-thuoc/page.tsx');
    expect(mua).toContain(
      "{ key: 'fpzt', header: 'Trạng thái nhập kho', align: 'center', labels: { '0': 'Chưa nhập kho', '1': 'Đã nhập kho' } }",
    );
    // Khóa cũ dot1495 đã cập nhật literal jls, không còn stale.
    const lock = readApp(
      'tests/unit/dot1495-pds-purchaseapproval-ddzt.test.ts',
    );
    expect(lock).toContain(
      '"{ key: \'jls\', header: \'Số bản ghi chi tiết\' }"',
    );
    expect(lock).not.toContain("jls', header: 'Số bản ghi chi tiết', align:");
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
