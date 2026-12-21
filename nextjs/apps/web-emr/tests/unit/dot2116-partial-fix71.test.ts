import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema, BaseApiRowsSchema } from '@/lib/baseapi';

// dot-2116 (partial-fix71) lọc lặng dòng rác menu/ứng dụng đã bị
// đảo ở dot-2226 (partial-fix178): spec .NET List<SysModuleVO>/
// List<AuthAppVO> (HIS.BaseAPI SystemController.cs:45,81,148)
// phần tử luôn object VO — dòng rác fail-closed, riêng menu
// Data=null + SUCCESS là rỗng thật -> [] (cs:52,88). Chi tiết
// spec ở dot2226-partial-fix178.test.ts.
describe('dot-2116 web-emr baseapi rows guard (partial-fix71, đảo dot-2226)', () => {
  it('dòng rác fail-closed, dòng object thật + [] giữ nguyên', () => {
    expect(BaseApiRowsSchema.parse([{ id: '1' }, { id: '2' }]))
      .toEqual([{ id: '1' }, { id: '2' }]);
    expect(BaseApiRowsSchema.parse([])).toEqual([]);
    for (const bad of [null, undefined, {}, 'x', 5, [null], [{ id: '1' }, 5], [[1]]]) {
      expect(BaseApiRowsSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });
  it('menu null rỗng thật -> [], dòng rác vẫn fail', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    // dot-2339: fixture {a:1} lệch spec SysModuleVO (id PK +
    // name/zt [Required]) -> dòng đủ danh tính theo spec.
    const menuRow = { id: 'm1', name: 'Menu', zt: '1' };
    expect(BaseApiMenuRowsSchema.parse([menuRow])).toEqual([menuRow]);
    expect(BaseApiMenuRowsSchema.safeParse([null, menuRow]).success).toBe(false);
  });
  it('baseapi không còn mảng object-rỗng passthrough trần', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('z.array(z.object({}).passthrough())');
  });
});
