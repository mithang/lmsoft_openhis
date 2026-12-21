import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AuthAppRowSchema, BaseApiRegAppRowsSchema } from '@/lib/baseapi';
import { normalizeRegApp } from '@/lib/reg-apps';

// dot-2352 (verify344 partial-fix304): web-base-web GetRegAppList
// còn HAI đường lỏng cùng endpoint (đối chiếu caller riêng, không
// sweep mù): (1) svc getRegAppList dùng record lỏng — consumer
// page.tsx ("N ứng dụng") + /api/connection-status (allSettled,
// chỉ đọc .length) nên dòng {}/thiếu danh tính/sai kiểu thành số
// giả; (2) catalog GET /api/applications dùng
// z.object({}).passthrough() rồi normalizeRegApp — dòng {} thành
// ứng dụng rỗng giả 200 trên trang ung-dung. Mirror web-or
// dot-2348 / web-herp dot-2350 / web-base-hosp dot-2351, spec
// .NET trực tiếp:
// - SystemController.cs (HIS.BaseAPI) GetRegAppListAsync
//   cs:147-152: SUCCESS vô điều kiện, Data=data, không nhánh
//   null (khác menu) -> Data=null KHÔNG phải rỗng thật.
// - AppManageDmnService.GetRegAppList cs:29-33:
//   GetByWhere(zt='1') Adapt<List<AuthAppVO>> -> rỗng thật [].
// - AuthAppVO 6 field: AuthId/AppId/AppName/Domain string?
//   Nullable:False; Host string? Nullable:True; AuthType int?
//   Nullable:True. SysAuthAppEntity: AuthId PK, AppId/AppName/
//   Domain [Required] string non-nullable, Host string,
//   AuthType int?.
// - Probe SELECT read-only (kế thừa dot-2348/2350/2351,
//   2026-12-22) dbo.Sys_Auth_App: 16 dòng, 12 zt='1'; cột NOT
//   NULL AuthId/AppId/AppName/Domain, Host/AuthType nullable;
//   zt='1' AuthId/AppId/AppName null/trắng 0/12 nhưng Domain
//   trắng 8/12 + Host trắng 12/12, AuthType null 0/12 giá trị
//   1..2 -> authId/appId/appName reqStr non-blank, domain
//   string bắt buộc có mặt (trắng hợp lệ thật), host
//   strictNullable, authType Int32 nullable (không siết enum
//   1/2, cột int legacy), passthrough.
const good = {
  authId: 'a1',
  appId: 'MRQC',
  appName: 'Kiem soat chat luong',
  domain: '',
  host: '',
  authType: 2,
};

describe('dot-2352 web-base-web GetRegAppList typed fail-closed (partial-fix304)', () => {
  it('[] rỗng thật + dòng đủ spec (domain/host trắng thật) + passthrough giữ nguyên', () => {
    expect(BaseApiRegAppRowsSchema.parse([])).toEqual([]);
    expect(BaseApiRegAppRowsSchema.parse([good])).toEqual([good]);
    const extra = { ...good, zt: '1' };
    expect(BaseApiRegAppRowsSchema.parse([extra])).toEqual([extra]);
    const nullables = { ...good, host: null, authType: null };
    expect(BaseApiRegAppRowsSchema.parse([nullables])).toEqual([nullables]);
    const minimal = { authId: 'a1', appId: 'MRQC', appName: 'Kiem soat', domain: 'x' };
    expect(BaseApiRegAppRowsSchema.parse([minimal])).toEqual([minimal]);
    // Đường catalog: normalize dòng spec giữ domain/host trắng thật.
    expect(normalizeRegApp(AuthAppRowSchema.parse(good))).toEqual({
      authId: 'a1',
      appId: 'MRQC',
      appName: 'Kiem soat chat luong',
      domain: '',
      host: '',
      authType: 2,
    });
    expect(normalizeRegApp(AuthAppRowSchema.parse(nullables)).authType).toBeNull();
  });

  it('dòng {}/thiếu/null/trắng/sai kiểu ở authId/appId/appName/domain fail-closed', () => {
    for (const bad of [
      {},
      { appId: 'MRQC' },
      { id: '1' },
      { authId: 'a1', appId: 'MRQC', appName: 'Kiem soat' },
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

  it('cả 2 caller khóa schema typed, record lỏng gỡ hẳn khỏi portal', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain('AuthAppRowSchema');
    expect(src).toContain(
      "post('/api/system/GetRegAppList', svcEnvelope('', operator), BaseApiRegAppRowsSchema, await svcAuth(operator))",
    );
    expect(src).not.toContain('BaseApiRowsSchema');
    expect(src).not.toContain('z.record(z.string(), z.unknown())');
    const route = readFileSync(
      join(process.cwd(), 'src/app/api/applications/route.ts'),
      'utf8',
    );
    expect(route).toContain('AuthAppRowSchema');
    expect(route).not.toContain('z.object({}).passthrough()');
  });
});
