import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiRowsSchema } from '@/lib/baseapi';

// dot-2116 (partial-fix71): GetMenuList/GetRegAppList/GetAppMenuList còn mảng object-rỗng
// passthrough trần — backend trả List<SysModuleVO>/List<AuthAppVO>
// object (HIS.BaseAPI SystemController). dot-2188 (verify181) bỏ
// lọc lặng của dot-2116: dòng rác fail-closed, [] thật giữ nguyên.
describe('dot-2116 web-base-hosp baseapi rows guard (partial-fix71)', () => {
  it('dòng rác fail-closed, giữ dòng object thật, không mảng fail-closed', () => {
    expect(BaseApiRowsSchema.parse([{ id: '1' }, { id: '2' }]))
      .toEqual([{ id: '1' }, { id: '2' }]);
    for (const bad of [[null], [5], ['x'], [[1]], [true], [{ id: '1' }, null]]) {
      expect(BaseApiRowsSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    expect(BaseApiRowsSchema.parse([])).toEqual([]);
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(BaseApiRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });
  it('bản nullable/optional giữ nguyên, dòng rác vẫn fail-closed', () => {
    expect(BaseApiRowsSchema.nullable().optional().parse(null)).toBeNull();
    expect(BaseApiRowsSchema.nullable().optional().parse(undefined)).toBeUndefined();
    expect(BaseApiRowsSchema.nullable().parse([{ a: 1 }])).toEqual([{ a: 1 }]);
    expect(BaseApiRowsSchema.nullable().safeParse([null, { a: 1 }]).success).toBe(false);
  });
  it('baseapi không còn mảng object-rỗng passthrough trần', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('z.array(z.object({}).passthrough())');
  });
});
