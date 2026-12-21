import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiRowsSchema } from '@/lib/baseapi';

// dot-2115 (partial-fix70): GetMenuList/GetMenuListbyAppId/GetRegAppList/GetsysDepartList(nullable)/GetItemDetailsList(nullable) còn mảng object-rỗng
// passthrough trần — 1 dòng rác vỡ cả danh sách; backend trả
// List<VO/entity> object (HIS.BaseAPI SystemController/
// OrgServiceController), mẫu pagedRows dot-2108/2114.
describe('dot-2115 web-or baseapi rows guard (partial-fix70)', () => {
  it('lọc dòng rác, giữ dòng object thật, không mảng fail-closed', () => {
    expect(BaseApiRowsSchema.parse([{ id: '1' }, null, 5, 'x', [1], true, { id: '2' }]))
      .toEqual([{ id: '1' }, { id: '2' }]);
    expect(BaseApiRowsSchema.parse([])).toEqual([]);
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(BaseApiRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });
  it('bản nullable giữ null, vẫn lọc dòng rác', () => {
    expect(BaseApiRowsSchema.nullable().parse(null)).toBeNull();
    expect(BaseApiRowsSchema.nullable().parse([null, { a: 1 }])).toEqual([{ a: 1 }]);
  });
  it('baseapi không còn mảng object-rỗng passthrough trần', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('z.array(z.object({}).passthrough())');
  });
});
