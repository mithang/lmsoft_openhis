import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiRegAppRowsSchema } from '@/lib/baseapi';

// dot-2348 (verify340 partial-fix300): web-or GetRegAppList con
// record long (residual verify339), doi chieu spec .NET truc
// tiep rieng endpoint nay:
// - Caller duy nhat getRegAppList (JWT dich vu dot-160) ->
//   POST /api/system/GetRegAppList; consumer trang chu
//   allSettled + /api/connection-status chi doc .length ->
//   dong {}/thieu danh tinh/sai kieu thanh "N ung dung" gia,
//   reject hien loi tuong minh (khong vo trang).
// - SystemController.cs GetRegAppListAsync cs:147-152 SUCCESS
//   vo dieu kien Data=data; AppManageDmnService.GetRegAppList
//   cs:29-33 GetByWhere(zt='1') (SugarRepository.cs:246-248
//   ToListAsync luon List) .Adapt<List<AuthAppVO>>() -> rong
//   that [], Data=null KHONG genuine empty (khac menu
//   dot-2347). FAIL/401 giu nguyen (api-client nem truoc schema).
// - AuthAppVO 6 field: AuthId/AppId/AppName/Domain string?
//   Nullable:False, Host string? Nullable:True, AuthType int?
//   Nullable:True. SysAuthAppEntity: AuthId PK, AppId/AppName/
//   Domain [Required] string non-nullable, Host string,
//   AuthType int?. Probe SELECT read-only 2026-12-22
//   dbo.Sys_Auth_App: 16 dong, 12 zt='1'; cot NOT NULL
//   AuthId/AppId/AppName/Domain, Host/AuthType YES nullable;
//   zt='1' AuthId/AppId/AppName null/trang 0/12 nhung Domain
//   trang 8/12 (AddAuthApp cs Domain ?? string.Empty) va Host
//   trang 12/12, AuthType null 0/12 gia tri 1..2. Nen
//   authId/appId/appName reqStr non-blank, domain string bat
//   buoc co mat (trang hop le that, null/thieu/sai kieu fail),
//   host strictNullable, authType Int32 nullable (khong siet
//   enum 1/2: cot int legacy), passthrough. Record long con
//   cho GetItemDetailsList (residual rieng, khong dong o day).
const good = {
  authId: 'auth-1',
  appId: 'OR',
  appName: 'Phong mo',
  domain: '',
  host: '',
  authType: 1,
};

describe('dot-2348 web-or GetRegAppList typed fail-closed (partial-fix300)', () => {
  it('rong that [] + dong du spec (domain/host trang) + passthrough giu nguyen', () => {
    expect(BaseApiRegAppRowsSchema.parse([])).toEqual([]);
    expect(BaseApiRegAppRowsSchema.parse([good])).toEqual([good]);
    const full = { ...good, domain: 'or.local', host: 'http://127.0.0.1', authType: 2 };
    expect(BaseApiRegAppRowsSchema.parse([full])).toEqual([full]);
    const extra = { ...good, zt: '1' };
    expect(BaseApiRegAppRowsSchema.parse([extra])).toEqual([extra]);
  });

  it('dong {}/thieu/null/trang/sai kieu o authId/appId/appName fail-closed', () => {
    for (const bad of [
      {},
      { a: 1 },
      { appId: 'OR', appName: 'X', domain: '' },
      { authId: 'a1', appName: 'X', domain: '' },
      { authId: 'a1', appId: 'OR', domain: '' },
      { ...good, authId: null },
      { ...good, authId: '  ' },
      { ...good, authId: 5 },
      { ...good, appId: null },
      { ...good, appId: '' },
      { ...good, appId: true },
      { ...good, appName: null },
      { ...good, appName: ' ' },
      { ...good, appName: [] },
      null,
      5,
      'x',
      [1],
      true,
    ]) {
      expect(BaseApiRegAppRowsSchema.safeParse([bad]).success, JSON.stringify(bad)).toBe(false);
    }
    expect(BaseApiRegAppRowsSchema.safeParse([good, {}]).success).toBe(false);
  });

  it('domain bat buoc co mat kieu string (trang giu), thieu/null/sai kieu fail', () => {
    const noDomain = { authId: 'a1', appId: 'OR', appName: 'X', host: '', authType: 1 };
    expect(BaseApiRegAppRowsSchema.safeParse([noDomain]).success).toBe(false);
    for (const bad of [
      { ...good, domain: null },
      { ...good, domain: 5 },
      { ...good, domain: {} },
    ]) {
      expect(BaseApiRegAppRowsSchema.safeParse([bad]).success, JSON.stringify(bad)).toBe(false);
    }
    expect(BaseApiRegAppRowsSchema.parse([{ ...good, domain: ' ' }])).toEqual([
      { ...good, domain: ' ' },
    ]);
  });

  it('host/authType nullable that: null/thieu/trang giu, sai kieu fail', () => {
    const minimal = { authId: 'a1', appId: 'OR', appName: 'X', domain: '' };
    expect(BaseApiRegAppRowsSchema.parse([minimal])).toEqual([minimal]);
    expect(
      BaseApiRegAppRowsSchema.parse([{ ...good, host: null, authType: null }]),
    ).toEqual([{ ...good, host: null, authType: null }]);
    for (const bad of [
      { ...good, host: 5 },
      { ...good, host: {} },
      { ...good, authType: '1' },
      { ...good, authType: 1.5 },
      { ...good, authType: 2147483648 },
      { ...good, authType: true },
    ]) {
      expect(BaseApiRegAppRowsSchema.safeParse([bad]).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('Data=null/thieu/sai kieu fail, khong thanh rong gia', () => {
    for (const bad of [null, undefined, {}, 'x', 5, true]) {
      expect(BaseApiRegAppRowsSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('caller GetRegAppList khoa schema typed, GetItemDetailsList typed o dot-2349', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain('AuthAppRowSchema');
    expect(src).toContain('BaseApiRegAppRowsSchema');
    const fn = src.slice(
      src.indexOf('export async function getRegAppList'),
      src.indexOf('// dot-2275'),
    );
    expect(fn).toContain(
      "'/api/system/GetRegAppList', svcEnvelope('', operator), BaseApiRegAppRowsSchema, await svcAuth(operator)",
    );
    expect(fn).not.toContain('BaseApiRowsSchema,');
    // dot-2349: fetchItemDetailsGroups khoa schema typed,
    // dinh nghia record long da go han.
    const itemFn = src.slice(src.indexOf('async function fetchItemDetailsGroups'));
    expect(itemFn).toContain('BaseApiItemDetailsRowsSchema,');
    expect(itemFn).not.toContain('BaseApiRowsSchema,');
    expect(src).not.toContain('export const BaseApiRowsSchema');
  });
});
