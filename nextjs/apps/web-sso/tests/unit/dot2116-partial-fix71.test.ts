import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiRowsSchema } from '@/lib/baseapi';

// dot-2116 (partial-fix71): GetSysUserPage.rows/GetMenuList/GetMenuListbyAppId/GetRegAppList/GetAppMenuList còn mảng object-rỗng
// passthrough trần — 1 dòng rác vỡ cả danh sách; backend trả
// List<SysModuleVO>/List<AuthAppVO>/SysUserVO object (HIS.BaseAPI
// SystemController/SysUserController), mẫu pagedRows dot-2108/2114
// và baseapi sett/cis/or/pds/mobile dot-2115.
describe('dot-2116 web-sso baseapi rows guard (partial-fix71)', () => {
  it('lọc dòng rác, giữ dòng object thật, không mảng fail-closed', () => {
    expect(BaseApiRowsSchema.parse([{ id: '1' }, null, 5, 'x', [1], true, { id: '2' }]))
      .toEqual([{ id: '1' }, { id: '2' }]);
    expect(BaseApiRowsSchema.parse([])).toEqual([]);
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(BaseApiRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });
  it('bản nullable/optional giữ nguyên, vẫn lọc dòng rác', () => {
    expect(BaseApiRowsSchema.nullable().optional().parse(null)).toBeNull();
    expect(BaseApiRowsSchema.nullable().optional().parse(undefined)).toBeUndefined();
    expect(BaseApiRowsSchema.nullable().parse([null, { a: 1 }])).toEqual([{ a: 1 }]);
  });
  it('baseapi không còn mảng object-rỗng passthrough trần', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('z.array(z.object({}).passthrough())');
  });
});
