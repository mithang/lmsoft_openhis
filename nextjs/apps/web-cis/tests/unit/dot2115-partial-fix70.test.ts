import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema, BaseApiRegAppRowsSchema } from '@/lib/baseapi';

// dot-2115 (partial-fix70) lọc lặng dòng rác — dot-2240
// (partial-fix192) đảo sang fail-closed theo spec .NET:
// GetMenuList/GetMenuListbyAppId/GetRegAppList trả
// List<SysModuleVO>/List<AuthAppVO> object (HIS.BaseAPI
// SystemController.cs:45,81,148); menu Data=null+SUCCESS
// (cs:52,88) là rỗng thật, GetRegAppList không nhánh null.
describe('dot-2115/2240 web-cis baseapi rows fail-closed', () => {
  it('dòng rác fail-closed, dòng object thật + rỗng thật giữ nguyên', () => {
    // dot-2353: fixture {id} lệch spec AuthAppVO -> dòng đủ
    // danh tính (domain trắng thật giữ nguyên).
    const app = { authId: 'a1', appId: 'CIS', appName: 'Kham benh', domain: '' };
    expect(BaseApiRegAppRowsSchema.parse([app, { ...app, authId: 'a2' }]))
      .toEqual([app, { ...app, authId: 'a2' }]);
    expect(BaseApiRegAppRowsSchema.parse([])).toEqual([]);
    for (const bad of [
      [app, null], [5], ['x'], [[1]], [true], [{ id: '1' }],
      null, undefined, {}, 'x', 5,
    ]) {
      expect(BaseApiRegAppRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });
  it('menu null là rỗng thật [], dòng rác vẫn fail; strict giữ null fail', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    // dot-2338: fixture {id:'1'} lệch spec (thiếu name/zt
    // [Required]) -> dòng đủ danh tính SysModuleVO.
    expect(BaseApiMenuRowsSchema.parse([{ id: '1', name: 'Menu', zt: '1' }]))
      .toEqual([{ id: '1', name: 'Menu', zt: '1' }]);
    expect(BaseApiMenuRowsSchema.safeParse([null, { a: 1 }]).success).toBe(false);
    expect(BaseApiRegAppRowsSchema.nullable().parse(null)).toBeNull();
    expect(BaseApiRegAppRowsSchema.nullable().safeParse([null, { a: 1 }]).success).toBe(false);
  });
  it('baseapi không còn mẫu lọc lặng / passthrough trần', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('z.array(z.object({}).passthrough())');
    expect(src).not.toContain('rows.filter(');
    expect(src).not.toContain('rows.flatMap(');
  });
});
