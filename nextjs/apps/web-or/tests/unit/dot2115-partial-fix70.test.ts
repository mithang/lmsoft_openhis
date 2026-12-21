import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiRowsSchema } from '@/lib/baseapi';

// dot-2115 (partial-fix70) đã đảo ở dot-2216 (partial-fix168):
// backend HIS.BaseAPI trả List<VO/entity> object
// (GetMenuList/GetMenuListbyAppId List<SysModuleVO>,
// GetRegAppList List<AuthAppVO>, GetItemDetailsList
// List<SysItemExtendVO>, GetsysDepartList
// List<SysDepartmentEntity>) — dòng null/số/chuỗi/mảng lồng là
// payload lệch spec, phải fail-closed thay vì lọc lặng thành
// danh sách thiếu dòng. Rỗng thật [] và Data=null (bản nullable)
// giữ nguyên.
describe('dot-2115 web-or baseapi rows guard (partial-fix70, đảo dot-2216)', () => {
  it('dòng rác lẫn dòng thật fail-closed, rỗng thật giữ rỗng, không mảng fail-closed', () => {
    expect(BaseApiRowsSchema.parse([{ id: '1' }, { id: '2' }]))
      .toEqual([{ id: '1' }, { id: '2' }]);
    for (const badRow of [null, 5, 'x', [1], true]) {
      expect(
        BaseApiRowsSchema.safeParse([{ id: '1' }, badRow, { id: '2' }]).success,
        String(badRow),
      ).toBe(false);
    }
    expect(BaseApiRowsSchema.parse([])).toEqual([]);
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(BaseApiRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });
  it('bản nullable giữ null, dòng rác vẫn fail-closed', () => {
    expect(BaseApiRowsSchema.nullable().parse(null)).toBeNull();
    expect(BaseApiRowsSchema.nullable().parse([{ a: 1 }])).toEqual([{ a: 1 }]);
    expect(BaseApiRowsSchema.nullable().safeParse([null, { a: 1 }]).success).toBe(false);
  });
  it('baseapi không còn lọc lặng dòng rác', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('rows.filter(');
    expect(src).toContain('z.array(z.record(z.unknown()))');
  });
});
