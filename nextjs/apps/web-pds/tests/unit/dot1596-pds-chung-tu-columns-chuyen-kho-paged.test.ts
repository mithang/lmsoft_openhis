import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1596: 2 residual chắc chắn web-pds (stacked dot-1588).
 * 1) chung-tu-nhap-xuat panel 2 (DrugAndStockSearchByPage): cột cũ
 *    ph/yxq/kcslStr/djslStr là cột lưới chi tiết theo lô của StockQuery
 *    gốc; SQL phân trang GetDrugAndStock tổng hợp theo thuốc/kho, select
 *    ypdm/ypmc/gg/dw/kcsl/kykc/slStr/sccj, không select 4 cột kia nên
 *    trống luôn (entity có property nhưng SQL không nạp). Đổi sang cột
 *    lưới chính như ton-kho cùng endpoint; keyword SQL chỉ LIKE ypmc
 *    nên placeholder 'Tên thuốc' như txtINPUTCODE gốc.
 * 2) chuyen-kho (OutOrInStored/RequestInfo): FE khai paged:true, gửi
 *    page/rows + hiện pager, nhưng API trả toàn bộ list (gốc
 *    Transfer/Warehousing không pager) nên page/rows bị bỏ qua, trang
 *    2+ hiện lại y hệt trang 1. Backend cắt trang thật, trả PageResult
 *    {rows,total,page,records} như mọi panel paged khác, giữ nguyên
 *    lọc sldh (dot-1580)/ffzt/fybm/yfbmCode.
 * Token #106 không tự quyết; DROP dot-1304/Shell/HO71 không đụng.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1596 PDS cột chung-tu theo SQL thật + chuyen-kho phân trang thật', () => {
  it('panel chung-tu dùng cột lưới chính, bỏ cột chi tiết lô trống', () => {
    const src = readApp('src/app/chung-tu-nhap-xuat/page.tsx');
    const panel = src.slice(src.indexOf("listEndpoint: '/api/DrugStockSearch/DrugAndStockSearchByPage'"));
    for (const key of ['ypdm', 'ypmc', 'gg', 'dw', 'kcsl', 'kykc', 'slStr', 'sccj']) {
      expect(panel, key).toContain(`{ key: '${key}',`);
    }
    for (const key of ['ph', 'yxq', 'kcslStr', 'djslStr']) {
      expect(panel, key).not.toContain(`{ key: '${key}',`);
    }
    expect(panel).toContain("searchPlaceholder: 'Tên thuốc',");
    expect(panel).toContain('Tồn tổng hợp theo thuốc/kho phục vụ tra chứng từ');
    expect(panel).not.toContain('Tồn kho theo lô phục vụ tra chứng từ');
    // ton-kho cùng endpoint đã dùng đúng bộ cột này từ trước.
    const tonKho = readApp('src/app/ton-kho/page.tsx');
    for (const key of ['dw', 'kcsl', 'kykc', 'slStr', 'sccj']) {
      expect(tonKho, key).toContain(`{ key: '${key}',`);
    }
    expect(tonKho).toContain("searchPlaceholder: 'Tên thuốc',");
  });

  it('bằng chứng gốc/SQL: lưới chính slStr/sccj, chi tiết mới có ph/kcslStr; SQL không select cột chi tiết', () => {
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/StorageManage/Views/DrugStockSearch/StockQuery.cshtml',
    );
    expect(view).toContain('id="txtINPUTCODE"');
    expect(view).toContain('placeholder="Tên thuốc"');
    expect(view).toContain("name: 'slStr'");
    expect(view).toContain("name: 'kcslStr'");
    expect(view).toContain("name: 'ph'");

    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/DrugStorage/DrugStoragePartDmnService.cs',
    );
    const start = svc.indexOf('public IList<DrugStockInfoVEntity> GetDrugAndStock(Pagination');
    const sql = svc.slice(start, svc.indexOf('public List<DrugStockInfo> SelectStock', start));
    expect(sql).toContain('s.ypCode ypdm');
    expect(sql).toContain('s.bmdw dw');
    expect(sql).toContain('s.kykc,kcsl');
    expect(sql).toContain('slStr');
    expect(sql).toContain('s.ycmc sccj');
    expect(sql).toContain("yp.ypmc LIKE '%'+@keyWord+'%'");
    for (const dead of ['kcslStr', 'djslStr', 'kcxx.ph', 'kcxx.yxq']) {
      expect(sql, dead).not.toContain(dead);
    }
  });

  it('chuyen-kho giữ paged/sldh, backend cắt trang PageResult thay list đầy đủ', () => {
    const page = readApp('src/app/chuyen-kho/page.tsx');
    expect(page).toContain("listEndpoint: '/api/OutOrInStored/RequestInfo', paged: true,");
    expect(page).toContain("searchPlaceholder: 'Số đơn đăng ký', searchParam: 'sldh'");

    const api = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/OutOrInStoredController.cs',
    );
    const start = api.indexOf('[HttpPost("RequestInfo")]');
    const action = api.slice(start, api.indexOf('[HttpPost("RequestMedicineInfo")]', start));
    expect(action).toContain('GetTransferOrders(req.sldh, req.yfbmCode,');
    expect(action).toContain('req.fybm, ffzt, req.startDate, req.endDate');
    expect(action).toContain('var p = ParityPaging.ToPagination(req);');
    expect(action).toContain('var page = Math.Max(1, p.page ?? 1);');
    expect(action).toContain('var rows = Math.Max(1, p.rows ?? 15);');
    expect(action).toContain('p.records = all.Count;');
    expect(action).toContain('all.Skip((int)skip).Take(rows).ToList()');
    expect(action).toContain('resp.data = ParityPaging.PageResult(');
    expect(action).not.toContain('resp.data = _drugStorageDmnService.GetTransferOrders');

    // ParityPanel paged đọc {rows,records}; Pagination.total suy từ records/rows.
    const panel = readApp('src/components/ParityPanel.tsx');
    expect(panel).toContain('setRows(listState.rows);');
    // dot-2107: records/total qua parityListState guard, không trần ?? nữa.
    expect(panel).toContain('setTotal(listState.total);');
    const paging = readRepo('Newtouch.HIS.Lib/NewtouchHIS.Lib.Base/Model/Interface/Pagination.cs');
    expect(paging).toContain('records % this.rows == 0 ? records / this.rows : records / this.rows + 1');
  });
});
