import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AuthAppRowSchema, BaseApiRegAppRowsSchema } from '@/lib/baseapi';

// dot-2359 (verify351 partial-fix311): web-sso GetRegAppList con
// record long — residual cuoi ho nay sau 10 portal (web-or
// dot-2348, web-herp 2350, base-hosp 2351, base-web 2352, cis
// 2353, emr 2354, mrms 2355, mrqc 2356, pds 2357, sett 2358),
// doi chieu caller/consumer rieng web-sso (khong mirror mu):
// caller duy nhat getRegAppList trong src/lib/baseapi.ts (JWT
// theo user that, envelope His.NextJS), nhung consumer doc that
// field chu khong chi .length: trang chu + /api/connection-status
// (so ung dung, allSettled), /api/apps (tra nguyen danh sach),
// /quan-tri/ung-dung AppsClient (appName/appId/authId/authType,
// xoa theo appId), /sso-index (appName/appId/authId + link tu
// domain/host), /quan-tri/menu/dong-bo (chon app). normalizeRegApp
// chi lam trang field hong -> dong {}/thieu danh tinh thanh ung
// dung gia trang trong danh sach/so dem/link, khong loi tuong minh.
// Spec .NET truc tiep:
// - SystemController.cs (HIS.BaseAPI) GetRegAppListAsync
//   cs:147-152: SUCCESS vo dieu kien, Data=data, khong nhanh
//   null (khac menu) -> Data=null KHONG phai rong that.
// - AppManageDmnService.GetRegAppList cs:29-33:
//   GetByWhere(zt='1') Adapt<List<AuthAppVO>> -> rong that [].
// - AuthAppVO 6 field: AuthId/AppId/AppName/Domain string?
//   Nullable:False; Host string? Nullable:True; AuthType int?
//   Nullable:True.
// - Probe SELECT read-only ke thua (Sys_Auth_App 12 dong
//   zt='1'): AuthId/AppId/AppName null/trang 0/12 nhung Domain
//   trang that 8/12, Host trang 12/12, AuthType 1..2 ->
//   authId/appId/appName reqStr non-blank, domain string bat
//   buoc co mat (trang hop le that, thieu/null/sai kieu
//   fail-closed), host strictNullable, authType Int32 nullable
//   (khong siet enum 1/2, cot int legacy), passthrough.
// KHONG cham duong rieng manage-api getAppDetail
// (ApplicationQuery PascalCase, AppDetailSchema + normalizeRegApp
// dung chung) — endpoint khac, ngoai residual nay.
const good = {
  authId: 'a1',
  appId: 'His.SSO',
  appName: 'Cong dang nhap',
  domain: '',
  host: '',
  authType: 1,
};

describe('dot-2359 web-sso GetRegAppList typed fail-closed (partial-fix311)', () => {
  it('[] rong that + dong du spec (domain/host trang that) + passthrough giu nguyen', () => {
    expect(BaseApiRegAppRowsSchema.parse([])).toEqual([]);
    expect(BaseApiRegAppRowsSchema.parse([good])).toEqual([good]);
    const extra = { ...good, zt: '1' };
    expect(BaseApiRegAppRowsSchema.parse([extra])).toEqual([extra]);
    const nullables = { ...good, host: null, authType: null };
    expect(BaseApiRegAppRowsSchema.parse([nullables])).toEqual([nullables]);
    const minimal = { authId: 'a1', appId: 'His.SSO', appName: 'SSO', domain: 'x' };
    expect(BaseApiRegAppRowsSchema.parse([minimal])).toEqual([minimal]);
  });

  it('dong {}/thieu/null/trang/sai kieu o authId/appId/appName/domain fail-closed', () => {
    for (const bad of [
      {},
      { appId: 'His.SSO' },
      { id: '1' },
      { authId: 'a1', appId: 'His.SSO', appName: 'SSO' },
      { ...good, authId: null },
      { ...good, authId: '  ' },
      { ...good, authId: 5 },
      { ...good, appId: null },
      { ...good, appId: '' },
      { ...good, appId: true },
      { ...good, appName: null },
      { ...good, appName: ' ' },
      { ...good, appName: {} },
      { ...good, domain: null },
      { ...good, domain: 5 },
      null,
      5,
      'x',
      [1],
      true,
    ]) {
      expect(BaseApiRegAppRowsSchema.safeParse([bad]).success, JSON.stringify(bad)).toBe(false);
      expect(AuthAppRowSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    expect(BaseApiRegAppRowsSchema.safeParse([good, {}]).success).toBe(false);
  });

  it('host/authType nullable that: null/thieu/trang giu, sai kieu fail', () => {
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
    // authType khong siet enum 1/2 (cot int legacy)
    expect(BaseApiRegAppRowsSchema.parse([{ ...good, authType: 3 }])).toEqual([
      { ...good, authType: 3 },
    ]);
  });

  it('payload ngoai mang (ke ca null) fail, khong thanh rong gia', () => {
    for (const bad of [null, undefined, {}, 'x', 5, true]) {
      expect(BaseApiRegAppRowsSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('caller khoa schema typed, record long go han, manage-api rieng giu nguyen', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain('AuthAppRowSchema');
    const regApp = src.slice(
      src.indexOf('export async function getRegAppList'),
      src.indexOf('export async function getAppMenuList'),
    );
    expect(regApp).toContain("'/api/system/GetRegAppList'");
    expect(regApp).toContain('BaseApiRegAppRowsSchema,');
    expect(regApp).toContain('raw.map(normalizeRegApp)');
    expect(src).not.toContain('BaseApiRowsSchema');
    expect(src).not.toContain('z.record(z.string(), z.unknown())');
    // Duong ApplicationQuery rieng khong bi siet theo residual nay.
    const manage = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    expect(manage).toContain('AppDetailSchema');
    expect(manage).toContain('normalizeRegApp(raw)');
  });
});
