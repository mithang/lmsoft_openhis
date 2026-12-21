import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema, SysUserPageSchema } from '@/lib/baseapi';

/**
 * dot-2263 partial-fix215 (verify255) — residual gốc "menu
 * rows=null web-emr chưa rà": đối chiếu spec .NET trực tiếp cho
 * thấy đã đóng từ dot-2226, không sửa thừa:
 * - HIS.BaseAPI SystemController.cs:45,52 GetMenuList +
 *   cs:81,88 GetMenuListbyAppId trả SUCCESS với
 *   Data = list != null ? list.Adapt<List<SysModuleVO>>() : null.
 * - SysConfigDmnService.cs:52,83 GetMenuListbyAppId return null
 *   khi 0 module hợp lệ; cs:180,189,207,237 GetMenuList return
 *   default/null khi 0 module / vai trò không có module nào.
 *   Tức Data=null+SUCCESS là rỗng thật hợp lệ -> [] (khác hẳn
 *   rows=null của trang phân trang dưới đây).
 * Residual kế tiếp cùng mẫu fail-closed trong web-emr:
 * getSysUserPage ở baseapi (trang chủ + probe connection-status)
 * còn rows .nullable().optional(). Spec .NET trực tiếp:
 * - SysUserController.cs:28-31 GetPagintionUserListAsync trả
 *   SUCCESS vô điều kiện BusResult<PageResponseRow<List<SysUserVO>>>.
 * - SysUserDmnService.cs:24,56-78 dựng pageData qua
 *   GetJoinOrderbyPageList, null-check phòng thủ trước ForEach
 *   (cs:74), return nguyên trạng — không nhánh gán rows=null.
 * - BaseDmnService.cs:276-285 rows=result của ToPageListAsync
 *   (luôn List: rỗng thật []+total 0, trang vượt cuối
 *   []+total>0), total=totalNumber.
 * - PageResponse.cs:5,15 total int, rows T? nullable chỉ là
 *   khai báo kiểu generic, không phải nhánh null thật.
 * Cùng kết luận lib/users.ts SysUserPageDataSchema (rows mảng
 * strict) + web-cis dot-2262. Nay SysUserPageSchema rows bắt
 * buộc mảng: null/thiếu/rác fail-closed (ApiClient BAD_SCHEMA,
 * caller allSettled hiện lỗi), rỗng thật giữ nguyên.
 */
const ROW = {
  id: 'u1',
  topOrganizeId: 'o1',
  account: '000000',
  gh: null,
  name: null,
  departmentCode: null,
  departmentName: null,
  locked: null,
  zt: '1',
};

describe('dot-2263 web-emr menu null rỗng thật + SysUser rows=null fail-closed (verify255)', () => {
  it('menu: Data=null+SUCCESS là rỗng thật -> [], dòng rác vẫn fail', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    expect(BaseApiMenuRowsSchema.safeParse([null]).success).toBe(false);
    expect(BaseApiMenuRowsSchema.safeParse(undefined).success).toBe(false);
  });

  it('SysUserPage: rows=null kể cả total=0 và rows thiếu hẳn đều lệch spec', () => {
    for (const bad of [
      { total: 0, rows: null },
      { total: 7, rows: null },
      { total: 0 },
      { total: 7 },
      { total: 0, rows: undefined },
      { total: 0, rows: {} },
      { total: 0, rows: 'x' },
      null,
      undefined,
    ]) {
      expect(SysUserPageSchema(0, 1).safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('SysUserPage: rỗng thật []/0, trang vượt cuối []/total>0, dòng thật giữ nguyên', () => {
    expect(SysUserPageSchema(0, 1).parse({ total: 0, rows: [] })).toEqual({ total: 0, rows: [] });
    expect(SysUserPageSchema(7, 1).parse({ total: 7, rows: [] })).toEqual({ total: 7, rows: [] });
    const parsed = SysUserPageSchema(0, 1).parse({ total: 7, rows: [ROW] });
    expect(parsed.total).toBe(7);
    expect(parsed.rows[0]).toMatchObject({
      account: '000000',
      gh: null,
      name: null,
      departmentCode: null,
      locked: null,
    });
  });

  it('SysUserPage: dòng rác/thiếu danh tính và total rác fail-closed', () => {
    for (const bad of [
      { total: 1, rows: [null] },
      { total: 1, rows: [{ id: 'u1', account: '000000' }] },
      { total: 1, rows: [ROW, null] },
      { total: -1, rows: [] },
      { total: 1.5, rows: [] },
      { rows: [] },
    ]) {
      expect(SysUserPageSchema(0, 1).safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('source lock: menu 2 đường dùng schema null-rỗng, SysUser dùng schema strict', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain("'/api/system/GetMenuList', svcEnvelope(req, operator), BaseApiMenuRowsSchema");
    expect(src).toContain("'/api/System/GetMenuListbyAppId'");
    expect(src).toContain("'/api/sysuser/GetSysUserPage', svcEnvelope(req, operator), SysUserPageSchema(req.offset, req.limit)");
    expect(src).not.toContain('SysUserVORowsSchema.nullable()');
  });
});
