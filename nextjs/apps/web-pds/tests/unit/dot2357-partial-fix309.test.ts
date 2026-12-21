import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AuthAppRowSchema, BaseApiRegAppRowsSchema } from '@/lib/baseapi';

// dot-2357 (verify349 partial-fix309): web-pds GetRegAppList còn
// record lỏng BaseApiRowsSchema — đối chiếu caller riêng web-pds
// (không copy mù mirror web-or dot-2348 / web-herp dot-2350 /
// web-base-hosp dot-2351 / web-base-web dot-2352 / web-cis
// dot-2353 / web-emr dot-2354 / web-mrms dot-2355 / web-mrqc
// dot-2356): CHỈ MỘT caller svc getRegAppList (đặc thù pds:
// baseApi().post + svcEnvelope + svcAuth, không postParsed/
// stripPayload như mrqc), consumer trang chủ page.tsx
// ("N ứng dụng") + /api/connection-status (reg-apps) — cả hai
// Promise.allSettled, chỉ đọc .length nên dòng {}/thiếu danh
// tính/sai kiểu thành số giả. Đã kiểm tra: web-pds KHÔNG có
// đường catalog /api/applications lỏng như base-hosp/base-web
// (không tồn tại src/app/api/applications; lib/catalog.ts là
// fetchSysItems GetItemDetailsList, không gọi GetRegAppList)
// nên chỉ đóng một đường này.
// Spec .NET trực tiếp:
// - SystemController.cs (HIS.BaseAPI) GetRegAppListAsync
//   cs:147-152: SUCCESS vô điều kiện, Data=data, không nhánh
//   null (khác menu) -> Data=null KHÔNG phải rỗng thật.
// - AppManageDmnService.GetRegAppList cs:29-33:
//   GetByWhere(zt='1') Adapt<List<AuthAppVO>> -> rỗng thật [].
// - AuthAppVO 6 field: AuthId/AppId/AppName/Domain string?
//   Nullable:False; Host string? Nullable:True; AuthType int?
//   Nullable:True.
// - Probe SELECT read-only kế thừa (Sys_Auth_App 12 dòng
//   zt='1'): AuthId/AppId/AppName null/trắng 0/12 nhưng Domain
//   trắng thật 8/12, Host trắng 12/12, AuthType 1..2 ->
//   authId/appId/appName reqStr non-blank, domain string bắt
//   buộc có mặt (trắng hợp lệ thật, thiếu/null/sai kiểu
//   fail-closed), host strictNullable, authType Int32 nullable
//   (không siết enum 1/2, cột int legacy), passthrough.
const good = {
  authId: 'a1',
  appId: 'PDS',
  appName: 'Duoc',
  domain: '',
  host: '',
  authType: 2,
};

describe('dot-2357 web-pds GetRegAppList typed fail-closed (partial-fix309)', () => {
  it('[] rỗng thật + dòng đủ spec (domain/host trắng thật) + passthrough giữ nguyên', () => {
    expect(BaseApiRegAppRowsSchema.parse([])).toEqual([]);
    expect(BaseApiRegAppRowsSchema.parse([good])).toEqual([good]);
    const extra = { ...good, zt: '1' };
    expect(BaseApiRegAppRowsSchema.parse([extra])).toEqual([extra]);
    const nullables = { ...good, host: null, authType: null };
    expect(BaseApiRegAppRowsSchema.parse([nullables])).toEqual([nullables]);
    const minimal = { authId: 'a1', appId: 'PDS', appName: 'PDS', domain: 'x' };
    expect(BaseApiRegAppRowsSchema.parse([minimal])).toEqual([minimal]);
  });

  it('dòng {}/thiếu/null/trắng/sai kiểu ở authId/appId/appName/domain fail-closed', () => {
    for (const bad of [
      {},
      { appId: 'PDS' },
      { id: '1' },
      { authId: 'a1', appId: 'PDS', appName: 'PDS' },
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

  it('host/authType nullable thật: null/thiếu/trắng giữ, sai kiểu fail', () => {
    for (const bad of [
      { ...good, host: 5 },
      { ...good, host: {} },
      { ...good, authType: '2' },
      { ...good, authType: 1.5 },
      { ...good, authType: 2147483648 },
      { ...good, authType: true },
    ]) {
      expect(BaseApiRegAppRowsSchema.safeParse([bad]).success, JSON.stringify(bad)).toBe(false);
    }
    // authType không siết enum 1/2 (cột int legacy)
    expect(BaseApiRegAppRowsSchema.parse([{ ...good, authType: 3 }])).toEqual([
      { ...good, authType: 3 },
    ]);
  });

  it('payload ngoài mảng (kể cả null) fail, không thành rỗng giả', () => {
    for (const bad of [null, undefined, {}, 'x', 5, true]) {
      expect(BaseApiRegAppRowsSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('caller duy nhất khóa schema typed, record lỏng gỡ hẳn, không có /api/applications', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain('AuthAppRowSchema');
    expect(src).toContain(
      "baseApi().post('/api/system/GetRegAppList', svcEnvelope('', operator), BaseApiRegAppRowsSchema, await svcAuth(operator))",
    );
    expect(src).not.toContain('BaseApiRowsSchema');
    expect(src).not.toContain('z.record(z.string(), z.unknown())');
    expect(existsSync(join(process.cwd(), 'src/app/api/applications/route.ts'))).toBe(false);
    const catalog = readFileSync(join(process.cwd(), 'src/lib/catalog.ts'), 'utf8');
    expect(catalog).not.toContain('GetRegAppList');
  });
});
