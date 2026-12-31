import { describe, expect, it } from 'vitest';
import {
  AuthAppRowSchema,
  BaseApiMenuRowsSchema,
  BaseApiRegAppRowsSchema,
  DrugFormulationUsageRowsSchema,
  DrugUsageRowsSchema,
  SysDepartmentRowsSchema,
  SysModuleRowSchema,
  SysOrgVoRowsSchema,
  SysUserSvcPageSchema,
  SysUserVORowsSchema,
} from '@/lib/baseapi';

/**
 * mrqc vòng 4 S4 — siết typed fail-closed họ dòng BaseAPI còn sót
 * passthrough/strip-unknown (baseapi.ts): menu SysModuleVO,
 * ứng dụng AuthAppVO, khoa SysDepartmentEntity, người dùng svc
 * SysUserVO (+ wrapper trang), tổ chức SysOrgVo, cách dùng thuốc
 * DrugUsageEntity/DrugFormulationUsageVO.
 * Trước: field danh tính đã strict (dot-2279/2309/2327/2342/2356)
 * nhưng field bí mật lạ non-null (apiKey/authorization/cookie/
 * sessionId/client_secret/privateKey/credential...) lọt
 * passthrough, stripPayload denylist hẹp không phủ các tên này
 * nên có thể tới browser; họ strip-unknown (org/thuốc) lọc thầm
 * field bí mật thay vì báo payload lệch spec; wrapper trang
 * người dùng strip thầm field lạ cấp trên cùng. Riêng SysUserVO
 * vendor trả userPassword/userSecretkey=null thật (users.ts
 * dot-111) — non-null là lệch spec, trước đây vẫn qua schema.
 * Sau: bí mật non-null mọi cấp (kể cả ''/0/false/[]/lồng
 * object/mảng/chuỗi JSON lồng) fail tường minh; []/0/null/false
 * nghiệp vụ thật, bí mật null/thiếu, extra lành tính của họ
 * passthrough và output đã strip của họ strip-unknown giữ nguyên.
 */
const menu = {
  id: 'm1', organizeId: null, parentId: null, name: 'Kiem soat ho so',
  enName: null, code: null, appId: 'MRQC', icon: null,
  urlAddress: '/mrqc', target: 'iframe', px: 0, description: null, zt: '1',
};
const authApp = {
  authId: 'a1', appId: 'MRQC', appName: 'Kiem soat chat luong',
  domain: '', host: '', authType: 0,
};
const dept = {
  id: 'd1', code: 'KS01', name: 'Khoa noi', organizeId: 'o1',
  topOrganizeId: 'o1', zt: '1', mzzybz: 0, yjbz: false,
  creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
  parentId: null, py: null, ybksbm: null, zxks: null, zlks: null,
  lastModifyTime: null, lastModifierCode: null, iscz: null,
  ybksbm2: null, px: null,
};
const user = {
  id: 'u1', topOrganizeId: 'o1', account: '000000',
  organizeId: null, organizeName: null, gh: null, name: null,
  departmentCode: null, departmentName: null, zt: null,
  languageType: null, locked: false,
  userPassword: null, userSecretkey: null,
};
const org = { topOrganizeId: 'o1', organizeId: 'o1', code: 'BV', name: 'Benh vien', parentId: null, gjjgdm: null, zt: '1' };
const drugUsage = { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc', py: null, px: 0, yplx: '1', createTime: null, creatorCode: null, lastModifyTime: null, lastModifierCode: null, zt: '1' };
const drugFormulation = { jxCode: '01', yfCode: '008', zt: '1' };

const ROWS = [
  { name: 'menu', schema: BaseApiMenuRowsSchema, row: menu },
  { name: 'authApp', schema: BaseApiRegAppRowsSchema, row: authApp },
  { name: 'dept', schema: SysDepartmentRowsSchema, row: dept },
  { name: 'user', schema: SysUserVORowsSchema, row: user },
  { name: 'org', schema: SysOrgVoRowsSchema, row: org },
  { name: 'drugUsage', schema: DrugUsageRowsSchema, row: drugUsage },
  { name: 'drugFormulation', schema: DrugFormulationUsageRowsSchema, row: drugFormulation },
] as const;

const SECRETS: Record<string, unknown>[] = [
  { apiKey: 'k' },
  { Authorization: 'Bearer x' },
  { client_secret: '' },
  { accessToken: 0 },
  { password: false },
  { privateKey: [] },
  { sessionId: 's' },
  { meta: { cookie: 'c' } },
  { meta: [{ credential: 'x' }] },
  { meta: '{"apiKey":"k"}' },
  { meta: JSON.stringify(JSON.stringify({ refresh_token: 'r' })) },
];

describe('mrqc r4 s4 — dòng BaseAPI chặn field bí mật non-null', () => {
  it('dòng thật + []/0/null/false nghiệp vụ + bí mật null giữ nguyên', () => {
    for (const { schema, row } of ROWS) {
      expect(schema.parse([])).toEqual([]);
      expect(schema.parse([row])).toEqual([expect.objectContaining(row)]);
      expect(schema.safeParse([{ ...row, apiKey: null, meta: { token: null } }]).success).toBe(true);
    }
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(SysModuleRowSchema.parse({ ...menu, extraCount: 0, extraFlag: false, extraList: [] }))
      .toMatchObject({ extraCount: 0, extraFlag: false, extraList: [] });
    expect(AuthAppRowSchema.parse({ ...authApp, zt: '1' })).toMatchObject({ zt: '1', authType: 0 });
  });

  it('extra lành tính: họ passthrough giữ, họ strip-unknown vẫn strip như cũ', () => {
    expect(SysDepartmentRowsSchema.parse([{ ...dept, extra: 'giu' }])[0])
      .toMatchObject({ extra: 'giu', mzzybz: 0, yjbz: false });
    expect(SysUserVORowsSchema.parse([{ ...user, extra: 0 }])[0])
      .toMatchObject({ extra: 0, locked: false, userPassword: null });
    const orgParsed = SysOrgVoRowsSchema.parse([{ ...org, extra: 'bo' }])[0] as Record<string, unknown>;
    expect(orgParsed).not.toHaveProperty('extra');
    const drugParsed = DrugUsageRowsSchema.parse([{ ...drugUsage, extra: 'bo' }])[0] as Record<string, unknown>;
    expect(drugParsed).not.toHaveProperty('extra');
  });

  it.each(ROWS.map((r) => [r.name, r] as const))(
    '%s: bí mật non-null mọi cấp fail (kể cả rỗng/0/false/lồng/chuỗi JSON)',
    (_name, { schema, row }) => {
      for (const secret of SECRETS) {
        expect(schema.safeParse([{ ...row, ...secret }]).success, JSON.stringify(secret)).toBe(false);
      }
    },
  );

  it('SysUserVO: userPassword/userSecretkey non-null fail, null thật qua', () => {
    expect(SysUserVORowsSchema.safeParse([{ ...user, userPassword: 'hash' }]).success).toBe(false);
    expect(SysUserVORowsSchema.safeParse([{ ...user, userSecretkey: 0 }]).success).toBe(false);
    expect(SysUserVORowsSchema.safeParse([user]).success).toBe(true);
  });

  it('wrapper trang người dùng svc: bí mật cấp trên/dòng fail, extra lành tính strip như cũ', () => {
    const schema = SysUserSvcPageSchema(0, 1);
    expect(schema.parse({ total: 0, rows: [] })).toEqual({ total: 0, rows: [] });
    expect(schema.parse({ total: 1, rows: [user], extra: 'bo' })).toEqual({
      total: 1,
      rows: [expect.objectContaining({ account: '000000', userPassword: null })],
    });
    expect(schema.safeParse({ total: 0, rows: [], apiKey: null }).success).toBe(true);
    for (const bad of [
      { total: 0, rows: [], apiKey: 'k' },
      { total: 0, rows: [], meta: { authorization: 'Bearer x' } },
      { total: 1, rows: [{ ...user, sessionId: 's' }] },
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });
});
