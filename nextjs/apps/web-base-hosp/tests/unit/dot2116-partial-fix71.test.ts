import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiRegAppRowsSchema } from '@/lib/baseapi';

// dot-2116 (partial-fix71): GetMenuList/GetRegAppList/GetAppMenuList còn mảng object-rỗng
// passthrough trần — backend trả List<SysModuleVO>/List<AuthAppVO>
// object (HIS.BaseAPI SystemController). dot-2188 (verify181) bỏ
// lọc lặng của dot-2116: dòng rác fail-closed, [] thật giữ nguyên.
// dot-2351 (partial-fix303): fixture cũ {id}/{a} thiếu danh tính
// AuthAppVO theo spec -> dòng đủ authId/appId/appName/domain;
// {id:'1'}/{a:1} nay fail-closed (chi tiết
// dot2351-partial-fix303.test.ts). Caller GetRegAppList dùng
// mảng strict (không nullable — Data=null không genuine).
const app = { authId: 'a1', appId: 'MRQC', appName: 'Kiem soat', domain: '' };
describe('dot-2116 web-base-hosp baseapi rows guard (partial-fix71)', () => {
  it('dòng rác fail-closed, giữ dòng object thật, không mảng fail-closed', () => {
    expect(BaseApiRegAppRowsSchema.parse([app])).toEqual([app]);
    for (const bad of [[null], [5], ['x'], [[1]], [true], [{ id: '1' }], [app, null]]) {
      expect(BaseApiRegAppRowsSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    expect(BaseApiRegAppRowsSchema.parse([])).toEqual([]);
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(BaseApiRegAppRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });
  it('bản nullable/optional giữ nguyên, dòng rác vẫn fail-closed', () => {
    expect(BaseApiRegAppRowsSchema.nullable().optional().parse(null)).toBeNull();
    expect(BaseApiRegAppRowsSchema.nullable().optional().parse(undefined)).toBeUndefined();
    expect(BaseApiRegAppRowsSchema.nullable().parse([app])).toEqual([app]);
    expect(BaseApiRegAppRowsSchema.nullable().safeParse([null, { a: 1 }]).success).toBe(false);
  });
  it('baseapi không còn mảng object-rỗng passthrough trần', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('z.array(z.object({}).passthrough())');
  });
});
