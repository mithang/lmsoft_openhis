import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema, BaseApiRegAppRowsSchema } from '@/lib/baseapi';

// dot-2115 (partial-fix70) lọc lặng dòng rác — dot-2241
// (partial-fix193) đảo sang fail-closed theo spec .NET:
// GetMenuList/GetMenuListbyAppId/GetRegAppList trả
// List<SysModuleVO>/List<AuthAppVO> object (HIS.BaseAPI
// SystemController.cs:45,81,148); menu Data=null+SUCCESS
// (cs:52,88) là rỗng thật, GetRegAppList không nhánh null.
// web-pds không gọi GetAppMenuList (cs:61).
describe('dot-2115/2241 web-pds baseapi rows fail-closed', () => {
  it('dòng rác fail-closed, dòng object thật + rỗng thật giữ nguyên', () => {
    // dot-2357: fixture {id} lệch spec AuthAppVO -> dòng đủ
    // danh tính (domain trắng thật giữ nguyên).
    const app = { authId: 'a1', appId: 'PDS', appName: 'PDS', domain: '' };
    expect(BaseApiRegAppRowsSchema.parse([app, { ...app, authId: 'a2' }]))
      .toEqual([app, { ...app, authId: 'a2' }]);
    expect(BaseApiRegAppRowsSchema.parse([])).toEqual([]);
    for (const bad of [
      [app, null], [5], ['x'], [[1]], [true],
      null, undefined, {}, 'x', 5,
    ]) {
      expect(BaseApiRegAppRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });
  it('menu null là rỗng thật [], dòng rác vẫn fail; strict giữ null fail', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    // dot-2343: fixture cũ {id:'1'} thiếu name/zt [Required]
    // lệch spec SysModuleVO — bổ sung đủ danh tính; dòng thiếu
    // name/zt nay fail-closed (xem dot2343-partial-fix295).
    const menuRow = { id: '1', name: 'Menu', zt: '1' };
    expect(BaseApiMenuRowsSchema.parse([menuRow])).toEqual([menuRow]);
    expect(BaseApiMenuRowsSchema.safeParse([{ id: '1' }]).success).toBe(false);
    expect(BaseApiMenuRowsSchema.safeParse([menuRow, null]).success).toBe(false);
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
