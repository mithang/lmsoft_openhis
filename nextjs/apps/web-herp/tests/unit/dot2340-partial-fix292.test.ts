import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema } from '@/lib/baseapi';

// dot-2340 (verify332 partial-fix292): web-herp menu còn
// BaseApiRowsSchema record lỏng — dòng {}/thiếu danh tính lọt
// thành "N mục menu" giả ở page.tsx + "N mục"/reachable giả ở
// /api/connection-status (getMenuList chỉ dùng .length qua
// allSettled). Mirror web-emr dot-2339 / web-cis dot-2338 /
// web-base-web dot-2337 / web-base-hosp dot-2336 / mobile
// dot-2335, spec .NET trực tiếp cho caller riêng web-herp:
// - Chỉ có getMenuList -> POST /api/system/GetMenuList (JWT
//   dịch vụ svcAuth, enrich vai trò BuildLoginStatusOpr,
//   ValidLimit:true); không có getAppMenuList/
//   getMenuListbyAppId consumer trong portal (grep 0).
//   Đường 401 JWT-gated không đổi.
// - SystemController.cs (HIS.BaseAPI) GetMenuList: SUCCESS
//   Data = list != null ? Adapt<List<SysModuleVO>>() : null.
// - SysConfigDmnService trả default/null khi 0 module /
//   roleIdList null / vai trò không có module ->
//   Data=null+SUCCESS là rỗng thật, giữ nullable->[];
//   validLimit lọc zt=="1" nhưng zt='0' vẫn hợp lệ theo cột,
//   không siết enum.
// - SysModuleVO (NewtouchHIS.Base.Domain.ValueObjects) 13
//   field string? (px int?); SysModuleEntity Id PK + Name
//   [Required], IEntity zt [Required] -> id/name/zt reqStr.
//   OrganizeId cột DB nullable (dùng chung mọi tổ chức khi
//   null), probe read-only Sys_Module 58 dòng (kế thừa
//   dot-2336): Id/Name/zt null/trắng 0/58, OrganizeId null
//   45 + trắng 1 -> 9 field còn lại strictNullable
//   (null/thiếu/trắng giữ, sai kiểu fail), px Int32
//   nullable, passthrough field thừa.
const good = {
  id: 'm1',
  organizeId: null,
  parentId: null,
  name: 'Vat tu kho',
  enName: null,
  code: null,
  appId: 'Herp',
  icon: null,
  urlAddress: '/herp',
  target: 'iframe',
  px: 1,
  description: null,
  zt: '1',
};

describe('dot-2340 web-herp menu typed fail-closed (partial-fix292)', () => {
  it('Data=null/[] là rỗng thật, dòng đủ spec + zt=0 + passthrough giữ nguyên', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([good])).toEqual([good]);
    expect(BaseApiMenuRowsSchema.parse([{ ...good, zt: '0' }])).toEqual([
      { ...good, zt: '0' },
    ]);
    const extra = { ...good, isOpenToOrg: true };
    expect(BaseApiMenuRowsSchema.parse([extra])).toEqual([extra]);
  });

  it('dòng {}/thiếu/null/trắng/sai kiểu ở id/name/zt fail-closed', () => {
    for (const bad of [
      {},
      { id: 'm1' },
      { a: 1 },
      { name: 'Menu', zt: '1' },
      { id: 'm1', zt: '1' },
      { id: 'm1', name: 'Menu' },
      { ...good, id: null },
      { ...good, id: '  ' },
      { ...good, id: 5 },
      { ...good, name: null },
      { ...good, name: '' },
      { ...good, name: true },
      { ...good, zt: null },
      { ...good, zt: ' ' },
      { ...good, zt: 1 },
      null,
      5,
      'x',
      [1],
      true,
    ]) {
      expect(BaseApiMenuRowsSchema.safeParse([bad]).success, JSON.stringify(bad)).toBe(false);
    }
    expect(BaseApiMenuRowsSchema.safeParse([good, {}]).success).toBe(false);
  });

  it('field nullable thật: null/thiếu/trắng giữ, sai kiểu fail', () => {
    const minimal = { id: 'm1', name: 'Menu', zt: '1' };
    expect(BaseApiMenuRowsSchema.parse([minimal])).toEqual([minimal]);
    expect(
      BaseApiMenuRowsSchema.parse([{ ...good, organizeId: '', parentId: ' ', px: null }]),
    ).toEqual([{ ...good, organizeId: '', parentId: ' ', px: null }]);
    for (const bad of [
      { ...good, organizeId: 5 },
      { ...good, parentId: {} },
      { ...good, enName: [] },
      { ...good, code: true },
      { ...good, appId: 1 },
      { ...good, icon: 1 },
      { ...good, urlAddress: 1 },
      { ...good, target: 1 },
      { ...good, description: 1 },
      { ...good, px: '1' },
      { ...good, px: 1.5 },
      { ...good, px: 2147483648 },
    ]) {
      expect(BaseApiMenuRowsSchema.safeParse([bad]).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('payload ngoài mảng/null fail, không thành rỗng giả', () => {
    for (const bad of [undefined, {}, 'x', 5, true]) {
      expect(BaseApiMenuRowsSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('caller getMenuList khóa schema typed, không còn record lỏng', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain('SysModuleRowSchema');
    expect(src).not.toContain(
      'export const BaseApiMenuRowsSchema = BaseApiRowsSchema.nullable()',
    );
    expect(src).toContain(
      "post('/api/system/GetMenuList', svcEnvelope(req, operator), BaseApiMenuRowsSchema, auth)",
    );
  });
});
