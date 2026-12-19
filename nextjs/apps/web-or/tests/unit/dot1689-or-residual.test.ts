import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { paginate } from '@/lib/drug-usage-dict';

/**
 * dot-1689 OR residual chắc chắn (stacked dot-1682 8ec8d535f; verify
 * dot-1682 PASS, không fix-forward bắt buộc):
 * - 5 catalog GetFormJson FindEntity(keyValue) không lọc cơ sở/hiệu
 *   lực -> đọc được bản ghi cơ sở khác/đã xóa nếu biết Id, trong khi
 *   DeleteData cùng controller + grid GetPagintionList đều lọc
 *   OrganizeId session + zt. Nay cùng predicate DeleteData. Chỉ đọc.
 * - GetSysChargeTemplateInfo nhận orgId (caller API/Web đều truyền
 *   OrganizeId session) nhưng SQL chỉ sfmbbh=@Id -> biết sfmbbh đọc
 *   được mẫu phí cơ sở khác, SysList lấy theo OrganizeId của mẫu đó.
 *   Nay lọc OrganizeId=@orgId như Search/GetChargeTemplateChargeItemList.
 *   Chỉ đọc; không đụng form Lưu mẫu phí mzzybz/kffw write semantics.
 * - GetOperations(string) hai nhánh lọc thiếu đóng ngoặc + like
 *   '@ssdm%' literal -> ssdm khác rỗng là SQL lỗi cú pháp (caller
 *   hiện tại chỉ gọi rỗng toàn danh mục dot-1682 nên chưa lộ). Nay
 *   lọc tiền tố mã/tên bằng tham số @ssdmLike. Chỉ đọc; không đổi
 *   nạp toàn danh mục/không cache của FilterOperations.
 * - /api/drug-usage page vượt total slice rỗng + trả page thô, lệch
 *   /api/drug-formulations paginate kẹp trang cuối + dashboard
 *   clampListPage dot-1674; paginate page/rows lẻ/NaN/<=0 lọt slice.
 *   Nay route dùng paginate, helper chuẩn hóa số nguyên.
 * Payload ghi/key/endpoint nguyên, không or-api/Shell/allowlist,
 * không probe GetNewFieldUniqueValueDB, không alias BedCode ch.
 * Backend OR.API/Infrastructure cần rebuild/redeploy mới live.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const INFRA = 'Newtouch.HIS.OR/Newtouch.OR.Infrastructure';
const API = 'Newtouch.HIS.OR/Newtouch.OR.API/Controllers';
const WEB = 'Newtouch.HIS.OR/Newtouch.OR.Web';
const PREDICATE =
  '_repo.FindEntity(p => p.Id == r.keyValue && p.OrganizeId == r.OrganizeId && p.zt == "1")';

describe('dot-1689 catalog GetFormJson lọc cơ sở/hiệu lực', () => {
  it('provenance: DeleteData cùng controller lọc org+zt, grid lọc org+zt', () => {
    const ctrl = readRepo(`${API}/CatalogControllers.cs`);
    // 5 DeleteData (tiền lệ) + 5 GetFormJson (mới) cùng predicate.
    expect(ctrl.split(PREDICATE).length - 1).toBe(10);
    const repo = readRepo(`${INFRA}/ORAnesthesiaRepo.cs`);
    expect(repo).toContain('sql.Append("and zt != 0");');
    expect(repo).toContain('sql.Append(" and organizeid = @organizeId");');
  });

  it('không còn FindEntity(keyValue) trần ở CatalogControllers', () => {
    const ctrl = readRepo(`${API}/CatalogControllers.cs`);
    expect(ctrl).not.toContain('_repo.FindEntity(r.keyValue)');
    expect(ctrl.match(/\[HttpPost\("GetFormJson"\)\]/g)).toHaveLength(5);
  });
});

describe('dot-1689 mẫu phí chi tiết lọc cơ sở', () => {
  it('provenance: caller truyền OrganizeId, Search/item-list lọc org', () => {
    const ctrl = readRepo(`${API}/ChargeAndCommonControllers.cs`);
    expect(ctrl).toContain('GetSysChargeTemplateInfo(r.keyValue, r.OrganizeId)');
    const web = readRepo(`${WEB}/Areas/SystemManage/Controllers/SysChargeTemplateController.cs`);
    expect(web).toContain('GetSysChargeTemplateInfo(keyValue,this.OrganizeId)');
    const svc = readRepo(`${INFRA}/SysChargeItemDmnService.cs`);
    expect(svc).toContain('WHERE mb.OrganizeId = @orgId');
    expect(svc).toContain('where a.OrganizeId = @orgId and a.sfmbbh = @sfmbbh');
  });

  it('SQL info lọc OrganizeId=@orgId + tham số orgId', () => {
    const svc = readRepo(`${INFRA}/SysChargeItemDmnService.cs`);
    expect(svc).toContain('where sfmbbh=@Id and OrganizeId=@orgId');
    expect(svc).toContain('new SugarParameter("@orgId",orgId)');
    expect(svc).not.toContain('where sfmbbh=@Id\n');
  });
});

describe('dot-1689 GetOperations(string) SQL tiền tố', () => {
  it('không còn like literal/thiếu ngoặc, lọc OR mã/tên bằng tham số', () => {
    const svc = readRepo(`${INFRA}/CommonDmnService.cs`);
    // dot-1706 fix-forward verify dot-1689: khóa đúng dòng SQL cũ;
    // literal trần còn trong comment CommonDmnService.cs:84 nên
    // assertion trần tự mâu thuẫn (đỏ trên chính tip).
    expect(svc).not.toContain("ssdm like '@ssdm%'");
    expect(svc).not.toContain("ssmc like '@ssdm%'");
    expect(svc).toContain(
      '" and (ssdm=@ssdm or ssdm like @ssdmLike or ssmc=@ssdm or ssmc like @ssdmLike) "',
    );
    expect(svc).toContain('new SugarParameter("@ssdmLike",(ssdm==null?"":ssdm)+"%")');
    // Nhánh rỗng toàn danh mục dot-1682 giữ nguyên: chỉ lọc khi có ssdm.
    expect(svc).toContain('where zt=\'1\' and organizeid=@orgId');
    const ctrl = readRepo(`${API}/ChargeAndCommonControllers.cs`);
    expect(ctrl).toContain('var dicCache = _commonDmnService.GetOperations("", organizeId);');
  });
});

describe('dot-1689 drug-usage pagination clamp', () => {
  it('paginate kẹp trang cuối, chuẩn hóa lẻ/NaN/<=0', () => {
    const rows = Array.from({ length: 43 }, (_, i) => i + 1);
    expect(paginate(rows, 999, 10)).toEqual({
      pageRows: [41, 42, 43], total: 43, page: 5, totalPages: 5,
    });
    expect(paginate(rows, 2, 10).pageRows).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
    expect(paginate(rows, 1.9, 10).page).toBe(1);
    expect(paginate(rows, Number.NaN, 10)).toMatchObject({ page: 1, totalPages: 5 });
    expect(paginate(rows, 0, 10).page).toBe(1);
    expect(paginate(rows, -3, 10).page).toBe(1);
    expect(paginate(rows, 1, 0).pageRows).toHaveLength(10);
    expect(paginate(rows, 1, Number.NaN).pageRows).toHaveLength(10);
    expect(paginate([], 999, 10)).toEqual({ pageRows: [], total: 0, page: 1, totalPages: 1 });
  });

  it('route drug-usage dùng paginate như drug-formulations, trả totalPages', () => {
    const route = read('src/app/api/drug-usage/route.ts');
    expect(route).toContain('paginate(filtered, page, rows)');
    expect(route).toContain('page: safePage, records: total, totalPages');
    expect(route).not.toContain('filtered.slice((page - 1) * rows, page * rows)');
    const formRoute = read('src/app/api/drug-formulations/route.ts');
    expect(formRoute).toContain('paginate(filtered, page, rows)');
  });
});
