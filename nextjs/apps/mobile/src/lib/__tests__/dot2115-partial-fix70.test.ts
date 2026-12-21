import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BaseApiRowsSchema } from '../base-api';

// dot-2115 (partial-fix70): probeMenuList/probeOrgList/
// probeDepartList/probeSysUserPage.rows còn mảng object-rỗng
// passthrough trần — 1 dòng rác vỡ cả probe; backend trả
// List<SysModuleVO>/List<SysOrgVo>/List<SysDepartmentEntity>
// object (HIS.BaseAPI), mẫu pagedRows dot-2108/2114.
describe('dot-2115 mobile base-api rows guard (partial-fix70)', () => {
  it('lọc dòng rác, giữ dòng object thật, không mảng fail-closed', () => {
    expect(BaseApiRowsSchema.parse([{ id: '1' }, null, 5, 'x', [1], true, { id: '2' }]))
      .toEqual([{ id: '1' }, { id: '2' }]);
    expect(BaseApiRowsSchema.parse([])).toEqual([]);
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(BaseApiRowsSchema.safeParse(bad).success).toBe(false);
    }
  });
  it('rows nullable/optional giữ nguyên, vẫn lọc dòng rác', () => {
    expect(BaseApiRowsSchema.nullable().optional().parse(null)).toBeNull();
    expect(BaseApiRowsSchema.nullable().optional().parse(undefined)).toBeUndefined();
    expect(BaseApiRowsSchema.nullable().parse([null, { a: 1 }])).toEqual([{ a: 1 }]);
  });
  it('base-api không còn mảng object-rỗng passthrough trần', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/base-api.ts'), 'utf8');
    expect(src).not.toContain('z.array(z.object({}).passthrough())');
  });
});
