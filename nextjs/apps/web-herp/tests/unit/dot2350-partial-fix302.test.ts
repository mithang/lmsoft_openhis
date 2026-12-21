import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiRegAppRowsSchema } from '@/lib/baseapi';

// dot-2350 (verify342 partial-fix302): web-herp GetRegAppList còn
// BaseApiRowsSchema record lỏng (caller production cuối cùng của
// record lỏng trong portal; menu đã typed dot-2340) — dòng
// {}/thiếu danh tính/sai kiểu lọt thành "N ứng dụng" giả ở
// page.tsx (appsRes.value.length) + "N mục"/reachable giả ở
// /api/connection-status (allSettled, chỉ đọc .length). Mirror
// web-or dot-2348, spec .NET trực tiếp:
// - SystemController.cs (HIS.BaseAPI) GetRegAppListAsync
//   cs:147-152: SUCCESS vô điều kiện, Data=data (không nhánh
//   null như menu) -> Data=null KHÔNG phải rỗng thật.
// - AppManageDmnService.GetRegAppList cs:29-33:
//   GetByWhere(zt='1') Adapt<List<AuthAppVO>> -> rỗng thật [].
// - AuthAppVO 6 field: AuthId/AppId/AppName/Domain string?
//   Nullable:False, Host string? Nullable:True, AuthType int?
//   Nullable:True. SysAuthAppEntity: AuthId PK, AppId/AppName/
//   Domain [Required] string non-nullable, Host string,
//   AuthType int?.
// - Probe SELECT read-only 2026-12-22 dbo.Sys_Auth_App: 16
//   dòng, 12 zt='1'; cột NOT NULL AuthId/AppId/AppName/Domain,
//   Host/AuthType nullable; zt='1' AuthId/AppId/AppName
//   null/trắng 0/12 nhưng Domain trắng 8/12 + Host trắng
//   12/12, AuthType null 0/12 giá trị 1..2 -> authId/appId/
//   appName reqStr non-blank, domain string bắt buộc có mặt
//   (trắng hợp lệ thật), host strictNullable, authType Int32
//   nullable (không siết enum 1/2, cột int legacy), passthrough.
const good = {
  authId: 'a1',
  appId: 'Herp',
  appName: 'Vat tu kho',
  domain: '',
  host: '',
  authType: 1,
};

describe('dot-2350 web-herp GetRegAppList typed fail-closed (partial-fix302)', () => {
  it('[] rỗng thật + dòng đủ spec (domain/host trắng thật) + passthrough giữ nguyên', () => {
    expect(BaseApiRegAppRowsSchema.parse([])).toEqual([]);
    expect(BaseApiRegAppRowsSchema.parse([good])).toEqual([good]);
    const extra = { ...good, zt: '1' };
    expect(BaseApiRegAppRowsSchema.parse([extra])).toEqual([extra]);
    const nullables = { ...good, host: null, authType: null };
    expect(BaseApiRegAppRowsSchema.parse([nullables])).toEqual([nullables]);
    const minimal = { authId: 'a1', appId: 'Herp', appName: 'Vat tu', domain: 'x' };
    expect(BaseApiRegAppRowsSchema.parse([minimal])).toEqual([minimal]);
  });

  it('dòng {}/thiếu/null/trắng/sai kiểu ở authId/appId/appName/domain fail-closed', () => {
    for (const bad of [
      {},
      { appId: 'Herp' },
      { id: '1' },
      { authId: 'a1', appId: 'Herp', appName: 'Vat tu' },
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
    }
    expect(BaseApiRegAppRowsSchema.safeParse([good, {}]).success).toBe(false);
  });

  it('host/authType nullable thật: null/thiếu/trắng giữ, sai kiểu fail', () => {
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

  it('caller getRegAppList khóa schema typed, record lỏng gỡ hẳn khỏi portal', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain('AuthAppRowSchema');
    expect(src).toContain(
      "post('/api/system/GetRegAppList', svcEnvelope('', operator), BaseApiRegAppRowsSchema, await svcAuth(operator))",
    );
    expect(src).not.toContain('BaseApiRowsSchema');
    expect(src).not.toContain('z.record(z.string(), z.unknown())');
  });
});
