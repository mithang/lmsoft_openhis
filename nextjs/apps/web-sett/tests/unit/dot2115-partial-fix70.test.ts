import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema, BaseApiRegAppRowsSchema } from '@/lib/baseapi';

// dot-2115 (partial-fix70) đảo dot-2242 (partial-fix194): spec .NET
// GetMenuList List<SysModuleVO> Data=null+SUCCESS là rỗng thật
// (SystemController.cs:45,52); GetRegAppList List<AuthAppVO>
// không nhánh null (cs:148). Dòng rác fail-closed, không lọc lặng.
describe('dot-2115/2242 web-sett baseapi rows fail-closed (partial-fix194)', () => {
  it('giữ dòng object thật + rỗng thật, dòng rác/không mảng fail-closed', () => {
    // dot-2358: fixture {id} lệch spec AuthAppVO -> dòng đủ
    // danh tính (domain trắng thật giữ nguyên).
    const app = { authId: 'a1', appId: 'Sett', appName: 'Sett', domain: '' };
    expect(BaseApiRegAppRowsSchema.parse([app, { ...app, authId: 'a2' }]))
      .toEqual([app, { ...app, authId: 'a2' }]);
    expect(BaseApiRegAppRowsSchema.parse([])).toEqual([]);
    for (const bad of [[app, null], [5], ['x'], [[1]], [true], null, undefined, {}, 'x', 5]) {
      expect(BaseApiRegAppRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });
  it('menu null -> [] rỗng thật, dòng rác vẫn fail; nullable caller giữ null', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    // dot-2344: fixture cũ {id:'1'} thiếu name/zt [Required]
    // lệch spec SysModuleVO -> bổ sung; thiếu name/zt fail-closed.
    expect(BaseApiMenuRowsSchema.parse([{ id: '1', name: 'Menu', zt: '1' }]))
      .toEqual([{ id: '1', name: 'Menu', zt: '1' }]);
    expect(BaseApiMenuRowsSchema.safeParse([{ id: '1' }]).success).toBe(false);
    expect(BaseApiMenuRowsSchema.safeParse([null, { a: 1 }]).success).toBe(false);
    expect(BaseApiRegAppRowsSchema.nullable().parse(null)).toBeNull();
    expect(BaseApiRegAppRowsSchema.nullable().safeParse([null, { a: 1 }]).success).toBe(false);
  });
  it('baseapi không còn lọc lặng/passthrough trần', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('z.array(z.object({}).passthrough())');
    expect(src).not.toContain('rows.filter(');
    // dot-2358: record lỏng gỡ hẳn khi GetRegAppList khóa typed.
    expect(src).not.toContain('z.array(z.record(z.string(), z.unknown()))');
  });
});
