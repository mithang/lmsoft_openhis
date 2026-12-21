import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema, BaseApiRegAppRowsSchema } from '@/lib/baseapi';

// dot-2116 (partial-fix71) lọc dòng rác — dot-2239 (partial-fix191)
// ĐẢO fail-closed: spec .NET List<SysModuleVO>/List<AuthAppVO>
// (HIS.BaseAPI SystemController.cs:45,61,148) phần tử luôn object;
// payload lệch spec phải lỗi tường minh thay danh sách thiếu dòng
// giả. Menu Data=null+SUCCESS là rỗng thật (cs:52,72 —
// SysConfigDmnService.cs:111,129,159,189,207,237) nên menu null -> [].
// dot-2352 (partial-fix304): fixture cũ {id}/{a} thiếu danh tính
// AuthAppVO theo spec -> dòng đủ authId/appId/appName/domain;
// {id:'1'} nay fail-closed (chi tiết
// dot2352-partial-fix304.test.ts). Caller GetRegAppList dùng
// mảng strict (không nullable — Data=null không genuine).
const app = { authId: 'a1', appId: 'MRQC', appName: 'Kiem soat', domain: '' };
describe('dot-2116/2239 web-base-web baseapi rows fail-closed', () => {
  it('giữ dòng object thật + [] rỗng thật, dòng rác fail-closed', () => {
    expect(BaseApiRegAppRowsSchema.parse([app])).toEqual([app]);
    expect(BaseApiRegAppRowsSchema.parse([])).toEqual([]);
    for (const junk of [null, 5, 'x', [1], true, { id: '1' }]) {
      expect(BaseApiRegAppRowsSchema.safeParse([app, junk]).success, String(junk)).toBe(false);
    }
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(BaseApiRegAppRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });
  it('menu: null là rỗng thật -> [], dòng rác vẫn fail, không mảng khác fail', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    // dot-2337: fixture {id:'m1'} lệch spec SysModuleVO (thiếu
    // name/zt [Required]) -> cập nhật theo spec, xem
    // dot2337-partial-fix289.test.ts.
    const menuRow = { id: 'm1', name: 'Menu', zt: '1' };
    expect(BaseApiMenuRowsSchema.parse([menuRow])).toEqual([menuRow]);
    expect(BaseApiMenuRowsSchema.safeParse([menuRow, null]).success).toBe(false);
    for (const bad of [undefined, {}, 'x', 5]) {
      expect(BaseApiMenuRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });
  it('bản nullable/optional ở caller giữ nguyên, dòng rác bên trong vẫn fail', () => {
    expect(BaseApiRegAppRowsSchema.nullable().optional().parse(null)).toBeNull();
    expect(BaseApiRegAppRowsSchema.nullable().optional().parse(undefined)).toBeUndefined();
    expect(BaseApiRegAppRowsSchema.nullable().parse([app])).toEqual([app]);
    expect(BaseApiRegAppRowsSchema.nullable().safeParse([null, { a: 1 }]).success).toBe(false);
  });
  it('baseapi không còn lọc lặng/passthrough trần', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('z.array(z.object({}).passthrough())');
    expect(src).not.toContain('rows.filter(');
    expect(src).toContain('BaseApiMenuRowsSchema');
  });
});
