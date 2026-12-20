import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1711 (stacked dot-1702 d6896e4c5; verify dot-1702 PASS tĩnh,
 * không fix-forward bắt buộc) — residual header/key lưới đúng gốc,
 * chỉ web-pds, tiếp nối dot-1694/1702:
 * (1) khang-sinh typeName 'Tên phân loại' (AntibioticTypeQuery).
 * (2) duyet-gia pfj 'Giá bán buôn mới' cả duyệt + lịch sử, lịch sử
 *     lsj 'Giá lẻ mới', tzsj 'Thời gian điều chỉnh'
 *     (PriceAdjustmentApproval/History; pfj/lsj là giá mới, giá gốc
 *     ypfj/ylsj).
 * (3) mua-thuoc ddbh 'Số đơn hàng', ddzt 'Trạng thái đơn hàng'
 *     (Purchase/Index).
 * (4) quay-thuoc px 'Sắp xếp', zt 'Hiệu lực' (PharmacyWindow/Index).
 * (5) thuoc-qua-han yxq 'Hạn sử dụng', kcslStr 'Số lượng tồn kho'
 *     (ExpiredDrugsView).
 * (6) thuoc-sap-het-han đúng ExpiredDateManage + SQL
 *     GetStockExpiredSearch: gg 'Quy cách thuốc', yxq 'Hạn sử
 *     dụng', tồn key slStr 'Số lượng tồn kho', nhà sản xuất key
 *     ycmc 'Nơi sản xuất thuốc' — trước key sccj không có trong SQL
 *     (chỉ select ycmc) nên cột trống luôn.
 * Không đụng Shell/HO71/token #106/gys/backend.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1711 PDS header/key lưới đúng gốc', () => {
  it('gốc: label từng view', () => {
    const web = 'Newtouch.HIS.PDS/Newtouch.PDS.Web/';
    expect(readRepo(`${web}Views/AntibioticType/AntibioticTypeQuery.cshtml`)).toContain(
      "{ label: 'Tên phân loại', name: 'typeName'",
    );
    const approval = readRepo(`${web}Views/DrugStorage/PriceAdjustmentApproval.cshtml`);
    expect(approval).toContain("{ label: 'Giá bán buôn mới', name: 'pfj'");
    expect(approval).toContain("{ label: 'Giá bán buôn gốc', name: 'ypfj'");
    const history = readRepo(`${web}Views/DrugStorage/PriceAdjustmentHistory.cshtml`);
    expect(history).toContain("{ label: 'Giá bán buôn mới', name: 'pfj'");
    expect(history).toContain("{ label: 'Giá lẻ mới', name: 'lsj'");
    expect(history).toContain("{ label: 'Thời gian điều chỉnh', name: 'tzsj'");
    const purchase = readRepo(
      `${web}Areas/OutOrInStoredManage/Views/Purchase/Index.cshtml`,
    );
    expect(purchase).toContain("{ label: 'Số đơn hàng', name: 'ddbh'");
    expect(purchase).toContain("label: 'Trạng thái đơn hàng', name: 'ddzt'");
    const window_ = readRepo(`${web}Views/PharmacyWindow/Index.cshtml`);
    expect(window_).toContain("{ label: 'Sắp xếp', name: 'px'");
    expect(window_).toContain('{ label: "Hiệu lực", name: "zt"');
    const expired = readRepo(
      `${web}Areas/StorageManage/Views/DrugStockSearch/ExpiredDrugsView.cshtml`,
    );
    expect(expired).toContain("{ label: 'Hạn sử dụng', name: 'yxq'");
    expect(expired).toContain("{ label: 'Số lượng tồn kho', name: 'kcslStr'");
    const manage = readRepo(
      `${web}Areas/StorageManage/Views/DrugStockSearch/ExpiredDateManage.cshtml`,
    );
    expect(manage).toContain("{ label: 'Quy cách thuốc', name: 'gg'");
    expect(manage).toContain("{ label: 'Nơi sản xuất thuốc', name: 'ycmc'");
    expect(manage).toContain("{ label: 'Số lượng tồn kho', name: 'slStr'");
    expect(manage).toContain("{ label: 'Hạn sử dụng', name: 'yxq'");
  });

  it('SQL GetStockExpiredSearch trả ycmc/slStr, không có sccj', () => {
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/DrugStorage/DrugStoragePartDmnService.cs',
    );
    const seg = svc.slice(
      svc.indexOf('GetStockExpiredSearch(Pagination'),
      svc.indexOf('#endregion', svc.indexOf('GetStockExpiredSearch(Pagination')),
    );
    expect(seg).toContain('ypmc,gg,ycmc,kcId,createtime');
    expect(seg).toContain('dbo.f_getComplexYpSlandDw(s.kykc,s.zhyz,s.bmdw,s.zxdw) slStr');
    expect(seg).not.toContain('sccj');
  });

  it('FE: header/key mới, header cũ vắng ở cột lưới', () => {
    const ks = readApp('src/app/khang-sinh/page.tsx');
    expect(ks).toContain("{ key: 'typeName', header: 'Tên phân loại' }");
    expect(ks).not.toContain("header: 'Tên loại kháng sinh'");
    const dg = readApp('src/app/duyet-gia/page.tsx');
    expect(dg.split("{ key: 'pfj', header: 'Giá bán buôn mới' }")).toHaveLength(3); // dot-1903 bỏ align right đúng gốc left
    expect(dg.split("{ key: 'lsj', header: 'Giá lẻ mới' }")).toHaveLength(3); // dot-1903
    expect(dg).toContain("{ key: 'tzsj', header: 'Thời gian điều chỉnh' }");
    expect(dg).not.toContain("header: 'Giá buôn");
    expect(dg).not.toContain("header: 'Giá lẻ'");
    expect(dg).not.toContain("header: 'Ngày điều chỉnh'");
    const mt = readApp('src/app/mua-thuoc/page.tsx');
    expect(mt).toContain("{ key: 'ddbh', header: 'Số đơn hàng' }");
    expect(mt).toContain("{ key: 'ddzt', header: 'Trạng thái đơn hàng',");
    expect(mt).not.toContain("header: 'Số đơn đặt'");
    expect(mt).not.toContain("header: 'Trạng thái đơn',");
    const qt = readApp('src/app/quay-thuoc/page.tsx');
    expect(qt).toContain("{ key: 'px', header: 'Sắp xếp' }");
    expect(qt).toContain("{ key: 'zt', header: 'Hiệu lực',");
    expect(qt).not.toContain("header: 'Thứ tự'");
    const qh = readApp('src/app/thuoc-qua-han/page.tsx');
    expect(qh).toContain("{ key: 'yxq', header: 'Hạn sử dụng', align: 'center' }");
    expect(qh).toContain("{ key: 'kcslStr', header: 'Số lượng tồn kho', align: 'center' }");
    expect(qh).not.toContain("header: 'Hạn dùng'");
    expect(qh).not.toContain("header: 'Tồn'");
    const sh = readApp('src/app/thuoc-sap-het-han/page.tsx');
    expect(sh).toContain("{ key: 'gg', header: 'Quy cách thuốc' }");
    expect(sh).toContain("{ key: 'yxq', header: 'Hạn sử dụng' }");
    expect(sh).toContain("{ key: 'slStr', header: 'Số lượng tồn kho' }");
    expect(sh).toContain("{ key: 'ycmc', header: 'Nơi sản xuất thuốc' }");
    expect(sh).not.toContain("{ key: 'sccj'");
    expect(sh).not.toContain("{ key: 'kcslStr'");
    expect(sh).not.toContain("header: 'Hạn dùng'");
  });
});
