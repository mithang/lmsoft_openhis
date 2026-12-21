import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema, BaseApiRowsSchema } from '@/lib/baseapi';

// dot-2115 (partial-fix70) đảo dot-2242 (partial-fix194): spec .NET
// GetMenuList List<SysModuleVO> Data=null+SUCCESS là rỗng thật
// (SystemController.cs:45,52); GetRegAppList List<AuthAppVO>
// không nhánh null (cs:148). Dòng rác fail-closed, không lọc lặng.
describe('dot-2115/2242 web-sett baseapi rows fail-closed (partial-fix194)', () => {
  it('giữ dòng object thật + rỗng thật, dòng rác/không mảng fail-closed', () => {
    expect(BaseApiRowsSchema.parse([{ id: '1' }, { id: '2' }]))
      .toEqual([{ id: '1' }, { id: '2' }]);
    expect(BaseApiRowsSchema.parse([])).toEqual([]);
    for (const bad of [[{ id: '1' }, null], [5], ['x'], [[1]], [true], null, undefined, {}, 'x', 5]) {
      expect(BaseApiRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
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
    expect(BaseApiRowsSchema.nullable().parse(null)).toBeNull();
    expect(BaseApiRowsSchema.nullable().safeParse([null, { a: 1 }]).success).toBe(false);
  });
  it('baseapi không còn lọc lặng/passthrough trần', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('z.array(z.object({}).passthrough())');
    expect(src).not.toContain('rows.filter(');
    expect(src).toContain('z.array(z.record(z.string(), z.unknown()))');
  });
});
