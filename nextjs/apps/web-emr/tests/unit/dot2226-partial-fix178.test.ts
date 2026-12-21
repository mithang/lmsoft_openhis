import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema, BaseApiRegAppRowsSchema } from '@/lib/baseapi';

// dot-2226 (partial-fix178): BaseApiRowsSchema passthrough menu/
// ứng dụng bỏ lọc lặng dot-2116, fail-closed theo spec .NET:
// - GetMenuList/GetMenuListbyAppId List<SysModuleVO>,
//   GetRegAppList List<AuthAppVO> (HIS.BaseAPI
//   SystemController.cs:45,81,148) — phần tử luôn object VO từ
//   query SqlSugar + Mapster Adapt, không null/vô hướng/mảng lồng.
// - Riêng menu Data=null + SUCCESS khi service trả null/default
//   (0 module/vai trò không có module, SystemController.cs:52,88
//   + SysConfigDmnService.cs:83,189,207,237) = rỗng thật -> [].
// - GetRegAppList không nhánh null (AppManageDmnService.cs:29)
//   nên mảng strict, null fail-closed.
describe('dot-2226 web-emr baseapi menu/app fail-closed (partial-fix178)', () => {
  it('menu: null rỗng thật -> [], dòng thật giữ nguyên văn, dòng rác fail', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    // dot-2339: dòng 2 cũ thiếu name/zt [Required] theo spec
    // SysModuleVO -> bổ sung đủ danh tính, parentId null giữ.
    const rows = [
      { id: 'm1', name: 'Menu', zt: '1' },
      { id: 'm2', name: 'Menu con', zt: '1', parentId: null },
    ];
    expect(BaseApiMenuRowsSchema.parse(rows)).toEqual(rows);
    for (const bad of [
      undefined, {}, 'x', 5, true,
      [null], [{ id: 'm1' }, 5], ['x'], [[1]], [true], [{ id: 'm1' }, null],
    ]) {
      expect(BaseApiMenuRowsSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('ứng dụng (GetRegAppList): mảng object strict, null/dòng rác fail, [] giữ', () => {
    // dot-2354: fixture {appId} thiếu danh tính AuthAppVO ->
    // dòng đủ spec (domain trắng thật giữ nguyên).
    const app = { authId: 'a1', appId: 'EMR', appName: 'Benh an', domain: '' };
    expect(BaseApiRegAppRowsSchema.parse([])).toEqual([]);
    expect(BaseApiRegAppRowsSchema.parse([app])).toEqual([app]);
    for (const bad of [
      null, undefined, {}, 'x', [null], [app, 'x'], [[1]], [0], [{ appId: 'EMR' }],
    ]) {
      expect(BaseApiRegAppRowsSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('caller: menu dùng schema nullable-rỗng, ứng dụng giữ strict, không còn lọc lặng', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain("'/api/system/GetMenuList', svcEnvelope(req, operator), BaseApiMenuRowsSchema");
    // dot-2354: GetRegAppList khóa schema typed AuthAppVO.
    expect(src).toContain("'/api/system/GetRegAppList', svcEnvelope('', operator), BaseApiRegAppRowsSchema");
    expect(src).not.toContain('.transform((rows) =>\n    rows.filter(');
  });
});
