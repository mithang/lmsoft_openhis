import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BaseApiMenuRowsSchema } from '../base-api';

// dot-2335 (verify327 partial-fix287): đóng residual verify326 —
// probeMenuList còn BaseApiRowsSchema record lỏng, dòng {} lọt
// thành probe "ok" giả ở connection.ts runProbe.
// Spec .NET trực tiếp:
// - SystemController.GetMenuListAsync (HIS.BaseAPI/Controllers/
//   SystemController.cs:43-52): SUCCESS Data = list != null ?
//   list.Adapt<List<SysModuleVO>>() : null.
// - SysConfigDmnService.GetMenuList(orgId,...) cs:180-245: trả
//   default khi 0 module (cs:189), null khi roleIdList null
//   (cs:207) / vai trò không có module (cs:237) -> Data=null+
//   SUCCESS là rỗng thật, giữ nullable->[]; validLimit lọc
//   zt=="1", Target != subpage.
// - SysModuleVO (Base.Domain/ValueObjects/SysManage/
//   SysModuleVO.cs): 13 field, mọi field string? trừ px int?.
// - SysModuleEntity: Id PK Nullable:False, Name [Required]
//   Nullable:False; ParentId/EnName/Code/Icon/UrlAddress/
//   Target/Description/AppId nullable, px int?. IEntity: zt
//   [Required] Nullable:False; OrganizeId [Required] NHƯNG cột
//   DB YES nullable + service query OrganizeId==null (dùng
//   chung mọi tổ chức) + VO comment null=dùng chung -> KHÔNG
//   siết OrganizeId.
// - Probe SELECT read-only 2026-12-22 Sys_Module 58 dòng: Id/
//   Name/zt NOT NULL null/trắng 0/58; OrganizeId null 45/58 +
//   trắng 1/58, ParentId null 7, Code 54, AppId 56, Icon 50,
//   UrlAddress 9, px 30, Description 57, EnName 56, Target
//   cột YES (0 null trong mẫu); zt 1:53/0:5.
const good = {
  id: 'm1',
  organizeId: null,
  parentId: null,
  name: 'Menu he thong',
  enName: null,
  code: null,
  appId: null,
  icon: null,
  urlAddress: '/sys',
  target: 'iframe',
  px: 1,
  description: null,
  zt: '1',
};

describe('dot-2335 mobile probeMenuList typed fail-closed (partial-fix287)', () => {
  it('Data=null/[] là rỗng thật, dòng đủ spec giữ nguyên', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([good])).toEqual([good]);
  });

  it('dòng {}/thiếu/null/trắng/sai kiểu ở id/name/zt fail-closed', () => {
    for (const bad of [
      {},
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
      expect(BaseApiMenuRowsSchema.safeParse([bad]).success).toBe(false);
    }
    // 1 dòng thật + 1 dòng rác: fail toàn bộ, không đếm giả.
    expect(BaseApiMenuRowsSchema.safeParse([good, {}]).success).toBe(false);
  });

  it('field nullable thật: null/thiếu/trắng giữ, sai kiểu fail', () => {
    const minimal = { id: 'm1', name: 'Menu', zt: '1' };
    expect(BaseApiMenuRowsSchema.parse([minimal])).toEqual([minimal]);
    expect(
      BaseApiMenuRowsSchema.parse([
        { ...good, organizeId: '', parentId: ' ', px: null },
      ]),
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
      expect(BaseApiMenuRowsSchema.safeParse([bad]).success).toBe(false);
    }
  });

  it('payload ngoài mảng/null fail, không thành rỗng giả', () => {
    for (const bad of [undefined, {}, 'x', 5, true]) {
      expect(BaseApiMenuRowsSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('caller probeMenuList khóa schema typed, không còn record lỏng', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/base-api.ts'), 'utf8');
    const menuFn = src.slice(
      src.indexOf('export async function probeMenuList'),
      src.indexOf('export async function probeOrgList'),
    );
    expect(menuFn).toContain('BaseApiMenuRowsSchema');
    expect(src).toContain('SysModuleRowSchema');
    expect(src).not.toContain(
      'export const BaseApiMenuRowsSchema = BaseApiRowsSchema.nullable()',
    );
  });
});
