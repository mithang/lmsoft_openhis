import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema, BaseApiRegAppRowsSchema } from '@/lib/baseapi';

/**
 * dot-2283 partial-fix235 (verify275) — residual web-sso
 * BaseApiRowsSchema nullable, doi chieu spec .NET truc tiep tung
 * endpoint dung schema nay trong src/lib/baseapi.ts:
 * - Menu (rong that hop le, giu nullable -> []): GetMenuList
 *   SystemController.cs:45,52, GetAppMenuList cs:61,72,
 *   GetMenuListbyAppId cs:81,88 deu SUCCESS +
 *   Data = list != null ? Adapt<List<SysModuleVO>>() : null;
 *   service SysConfigDmnService.cs:81-83 (byAppId), cs:109-111 +
 *   157-159 (overload appId), cs:187-189 + 235-237 (overload org)
 *   tra null/default khi 0 module / vai tro khong co module.
 *   Truoc day schema mang tran bien rong that thanh loi gia.
 * - Luon List (bo nullable, fail-closed): GetRegAppList
 *   SystemController.cs:148-151 SUCCESS vo dieu kien,
 *   AppManageDmnService.cs:29-32 GetByWhere zt="1"
 *   (SugarRepository.cs:246-249 ToListAsync) + Adapt, khong nhanh
 *   null; GetSysUserPage SysUserController.cs:28-31 SUCCESS vo
 *   dieu kien PageResponseRow<List<SysUserVO>>, service
 *   SysUserDmnService.cs:24,56-78 qua GetJoinOrderbyPageList
 *   BaseDmnService.cs:276-285 rows=ToPageListAsync nen rows luon
 *   mang ([]+total 0 / trang vuot cuoi []+total>0), null/thieu
 *   la lech spec. Truoc day rows nullable.optional + fallback
 *   rong bien upstream hong thanh "0 nguoi dung" gia.
 * dot-2287 cap nhat: loc dong rac dot-2116 da dao sang
 * strict-record fail-closed; GetSysUserPage dung
 * SysUserSvcPageSchema (field-level/slice) thay BaseApiRowsSchema.
 */
describe('dot-2283 web-sso BaseApiRowsSchema nullable theo spec (partial-fix235)', () => {
  it('menu: Data=null+SUCCESS la rong that -> [], [] va dong that giu nguyen', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    // dot-2345: fixture menu bo sung name/zt [Required] theo
    // SysModuleVO 13/13; dong thieu name/zt fail-closed.
    expect(BaseApiMenuRowsSchema.parse([
      { id: '1', name: 'Menu 1', zt: '1' },
      { id: '2', name: 'Menu 2', zt: '1' },
    ])).toEqual([
      { id: '1', name: 'Menu 1', zt: '1' },
      { id: '2', name: 'Menu 2', zt: '1' },
    ]);
    expect(BaseApiMenuRowsSchema.safeParse([{ id: '1' }]).success).toBe(false);
    for (const junk of [null, 5, 'x', [1], true]) {
      expect(BaseApiMenuRowsSchema.safeParse([{ id: '1', name: 'Menu', zt: '1' }, junk]).success).toBe(false);
    }
  });
  it('menu: data rac khong mang van fail-closed, khong nuot thanh []', () => {
    for (const bad of [undefined, {}, 'x', 5, true]) {
      expect(BaseApiMenuRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });
  it('luon-List (GetRegAppList): null/thieu/dong rac fail, [] that giu', () => {
    // dot-2359: fixture AuthApp du danh tinh (domain trang that);
    // dong {id} thieu danh tinh fail-closed theo AuthAppVO 6/6.
    const goodApp = { authId: 'a1', appId: 'His.SSO', appName: 'SSO', domain: '', host: '', authType: 1 };
    expect(BaseApiRegAppRowsSchema.parse([])).toEqual([]);
    expect(BaseApiRegAppRowsSchema.parse([goodApp, { ...goodApp, authId: 'a2' }]))
      .toEqual([goodApp, { ...goodApp, authId: 'a2' }]);
    for (const bad of [null, undefined, {}, 'x', 5, [goodApp, null], [{ id: '1' }]]) {
      expect(BaseApiRegAppRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });
  it('source: 3 endpoint menu dung MenuRows, RegApp/SysUserPage mang bat buoc', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain('SysModuleRowSchema'); // dot-2345 typed, khong con record long
    expect(src.match(/BaseApiMenuRowsSchema,/g)).toHaveLength(2);
    expect(src).toContain("'/api/system/GetAppMenuList'");
    expect(src).toContain('BaseApiMenuRowsSchema);');
    expect(src).toContain('SysUserSvcPageSchema(req.offset, req.limit)');
    expect(src).not.toContain('rows: BaseApiRowsSchema');
    expect(src).not.toContain('BaseApiRowsSchema.nullable().optional()');
    expect(src).not.toContain('res.rows ?? []');
    // GetRegAppList giu schema strict (khong nullable hoa theo menu)
    const regApp = src.slice(
      src.indexOf('export async function getRegAppList'),
      src.indexOf('export async function getAppMenuList'),
    );
    expect(regApp).toContain('BaseApiRegAppRowsSchema,'); // dot-2359 typed 6/6
    expect(regApp).not.toContain('BaseApiMenuRowsSchema');
  });
});
