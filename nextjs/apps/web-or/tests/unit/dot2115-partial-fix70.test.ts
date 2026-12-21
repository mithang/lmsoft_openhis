import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiItemDetailsRowsSchema } from '@/lib/baseapi';

// dot-2115 (partial-fix70) đã đảo ở dot-2216 (partial-fix168):
// backend HIS.BaseAPI trả List<VO/entity> object
// (GetMenuList/GetMenuListbyAppId List<SysModuleVO>,
// GetRegAppList List<AuthAppVO>, GetItemDetailsList
// List<SysItemExtendVO>, GetsysDepartList
// List<SysDepartmentEntity>) — dòng null/số/chuỗi/mảng lồng là
// payload lệch spec, phải fail-closed thay vì lọc lặng thành
// danh sách thiếu dòng. dot-2349 (partial-fix301): caller cuối
// GetItemDetailsList khóa schema typed field-level, record lỏng
// BaseApiRowsSchema gỡ hẳn — test này khóa theo schema typed đó.
const good = { type: 'cqfs', items: [{ name: 'Ra khu', code: '1', zt: '1' }] };

describe('dot-2115 web-or baseapi rows guard (partial-fix70, đảo dot-2216, typed dot-2349)', () => {
  it('dòng rác lẫn dòng thật fail-closed, rỗng thật giữ rỗng, không mảng fail-closed', () => {
    expect(BaseApiItemDetailsRowsSchema.parse([good])).toEqual([good]);
    for (const badRow of [null, 5, 'x', [1], true, { id: '1' }]) {
      expect(
        BaseApiItemDetailsRowsSchema.safeParse([good, badRow]).success,
        String(badRow),
      ).toBe(false);
    }
    expect(BaseApiItemDetailsRowsSchema.parse([])).toEqual([]);
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(BaseApiItemDetailsRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });
  it('baseapi không còn lọc lặng dòng rác/record lỏng', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('rows.filter(');
    expect(src).not.toContain('export const BaseApiRowsSchema');
    expect(src).not.toContain('z.array(z.record(z.unknown()))');
    expect(src).toContain('BaseApiItemDetailsRowsSchema');
  });
});
