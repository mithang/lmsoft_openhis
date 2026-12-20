import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { gridPageRows } from '@/lib/or-lookup';

/**
 * dot-1682 OR residual chắc chắn (stacked dot-1674 5c9b2df02):
 * - Tra phẫu thuật GetOperations/GetOperationAjax: dicCache gốc Web
 *   là TOÀN danh mục rồi lọc partial trong bộ nhớ, nhưng port API
 *   gọi overload string[] exact-match ssdm IN (...) và ném
 *   FailedException khi rỗng -> nhánh rỗng Take(100) không bao giờ
 *   tới (FE gửi ssdmData=[] khi trống), tìm partial mã/tên chỉ còn
 *   exact code. Nay nạp toàn danh mục qua overload string rỗng
 *   (tiền lệ ClientsDataController) + guard null ssdm/ssmc khi
 *   Contains. Chỉ đọc.
 * - GetBqlist: điều kiện exists staff-ward kiểm bqcode thay vì
 *   staffgh, mọi caller hiện tại staffgh=null (@ysgh='') nên tra
 *   theo code luôn rỗng. Nay kiểm đúng staffgh. Chỉ đọc.
 * - records hardcode 1: GetGridListOP (records=1,total=Count) và
 *   5 catalog GetGridList (1/1) làm FE GridPanel (records||total)
 *   hiện "Tổng 1 dòng"/1 trang. Nay records=Count / PageResult như
 *   endpoint kề bên. Chỉ đọc.
 * - GridPanel phân trang: endpoint trả toàn bộ dòng
 *   (rows.length===records>pageSize) hiện hết ở trang 1, Trang sau
 *   lặp toàn bộ; gridPageRows slice client theo trang đã kẹp,
 *   payload server-paged (records>rows.length) giữ nguyên.
 * Form Lưu mẫu phí hardcode mzzybz/kffw/zt: giữ nguyên, cần quyết
 * định riêng (dot-1674), không đổi đường ghi. Backend OR.API/
 * Infrastructure cần rebuild/redeploy mới có hiệu lực live;
 * payload ghi/key/endpoint nguyên, không or-api/Shell/allowlist,
 * không probe GetNewFieldUniqueValueDB.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const INFRA = 'Newtouch.HIS.OR/Newtouch.OR.Infrastructure';
const API = 'Newtouch.HIS.OR/Newtouch.OR.API/Controllers';
const WEB = 'Newtouch.HIS.OR/Newtouch.OR.Web';

describe('dot-1682 tra phẫu thuật partial/rỗng', () => {
  it('provenance: gốc dicCache toàn danh mục + lọc Contains, overload string[] exact + ném rỗng', () => {
    const web = readRepo(`${WEB}/Areas/Operation/Controllers/CommonController.cs`);
    expect(web).toContain('result = dicCache.Take(100).ToList();');
    expect(web).toContain('p.ssdm.Contains(ssdmData[0]) || p.ssmc.Contains(ssdmData[0])');
    const svc = readRepo(`${INFRA}/CommonDmnService.cs`);
    expect(svc).toContain('throw new FailedException("Mã phẫu thuật không được để trống");');
    expect(svc).toContain("ssdm in(select col from dbo.f_split(@ssdm,','))");
    const clients = readRepo(`${WEB}/Controllers/ClientsDataController.cs`);
    expect(clients).toContain('_commonDmnService.GetOperations("", OrganizeId ?? "1")');
    const fe = read('src/app/lich-mo/dang-ky/Client.tsx');
    expect(fe).toContain("endpoint=\"/api/Common/GetOperations\"");
    expect(fe).toContain('ssdmData: v.code ? [v.code] : []');
  });

  it('API nạp toàn danh mục qua overload string rỗng, guard null Contains', () => {
    const ctrl = readRepo(`${API}/ChargeAndCommonControllers.cs`);
    expect(ctrl).toContain('var dicCache = _commonDmnService.GetOperations("", organizeId);');
    expect(ctrl).not.toContain('GetOperations(ssdmData, organizeId)');
    expect(ctrl).toContain('(p.ssdm != null && p.ssdm.Contains(ssdmData[0]))');
    expect(ctrl).toContain('(p.ssmc != null && p.ssmc.Contains(ssdmData[0]))');
    expect(ctrl).toContain('return dicCache.Take(100).ToList();');
  });
});

describe('dot-1682 GetBqlist kiểm đúng staffgh', () => {
  it('exists staff-ward chỉ khi có staffgh; caller hiện tại staffgh=null', () => {
    const svc = readRepo(`${INFRA}/CommonDmnService.cs`);
    expect(svc).toContain('if (!string.IsNullOrWhiteSpace(staffgh))');
    expect(svc).toContain('b.staffgh = @ysgh');
    expect(svc).toContain('new SugarParameter("@ysgh",staffgh==null?"":staffgh)');
    const ctrl = readRepo(`${API}/ChargeAndCommonControllers.cs`);
    expect(ctrl).toContain('_commonDmnService.GetBqlist(r.code, r.OrganizeId, null)');
  });
});

describe('dot-1682 records không hardcode 1', () => {
  it('GetGridListOP records=Count như GetPatGridList kề bên', () => {
    const ctrl = readRepo(`${API}/OpApplyController.cs`);
    expect(ctrl).toContain('records = oplist.Count, total = oplist.Count');
    expect(ctrl).not.toContain('records = 1');
    expect(ctrl).toContain('total = pat.Count, page = 1, records = pat.Count');
  });

  it('5 catalog GetGridList dùng PageResult, không còn 1/1', () => {
    const ctrl = readRepo(`${API}/CatalogControllers.cs`);
    expect(ctrl).not.toContain('records = 1, total = 1');
    // 5 GetGridList + 5 GetPagintionList cùng PageResult.
    expect(ctrl.split('ParityPaging.PageResult(list, pagination)').length - 1).toBe(10);
  });
});

describe('dot-1682 gridPageRows slice payload toàn bộ', () => {
  const rows43 = Array.from({ length: 43 }, (_, i) => i + 1);

  it('toàn bộ 43 dòng: trang 1/2/3 = 20/20/3, vượt trang kẹp trang cuối', () => {
    expect(gridPageRows(rows43, 1, 20, 43)).toEqual(rows43.slice(0, 20));
    expect(gridPageRows(rows43, 2, 20, 43)).toEqual(rows43.slice(20, 40));
    expect(gridPageRows(rows43, 3, 20, 43)).toEqual([41, 42, 43]);
    expect(gridPageRows(rows43, 999, 20, 43)).toEqual([41, 42, 43]);
    expect(gridPageRows(rows43, 0, 20, 43)).toEqual(rows43.slice(0, 20));
  });

  it('server-paged (records>rows) và <=pageSize giữ nguyên rows', () => {
    const page2 = rows43.slice(20, 40);
    expect(gridPageRows(page2, 2, 20, 43)).toEqual(page2);
    expect(gridPageRows([1, 2, 3], 1, 20, 3)).toEqual([1, 2, 3]);
    expect(gridPageRows([], 1, 20, 0)).toEqual([]);
    // records sai lệch kiểu cũ (1) không slice bừa trước rebuild backend.
    expect(gridPageRows(rows43, 1, 20, 1)).toEqual(rows43);
  });

  it('wiring GridPanel qua gridPageRows với records||total', () => {
    const parity = read('src/components/OrParity.tsx');
    expect(parity).toContain(
      'rows={gridPageRows(grid.rows, page, pageSize, grid.records || grid.total)}',
    );
    expect(parity).not.toContain('rows={grid.rows}');
  });
});
