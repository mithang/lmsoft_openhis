import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema, BaseApiRegAppRowsSchema } from '@/lib/baseapi';

// dot-2116 (partial-fix71) lọc dòng rác — dot-2237 (partial-fix189)
// ĐẢO fail-closed: spec .NET List<SysModuleVO>/List<AuthAppVO>
// (HIS.BaseAPI SystemController.cs:45,81,148) phần tử luôn object;
// payload lệch spec phải lỗi tường minh thay danh sách thiếu dòng
// giả. Menu Data=null+SUCCESS là rỗng thật (cs:52,88 —
// SysConfigDmnService.cs:83,189,207,237) nên menu null -> [].
describe('dot-2116/2237 web-mrqc baseapi rows fail-closed', () => {
  it('giữ dòng object thật + [] rỗng thật, dòng rác fail-closed', () => {
    // dot-2356: fixture {id} lệch spec AuthAppVO -> dòng đủ
    // danh tính (domain trắng thật giữ nguyên).
    const app = { authId: 'a1', appId: 'MRQC', appName: 'MRQC', domain: '' };
    expect(BaseApiRegAppRowsSchema.parse([app, { ...app, authId: 'a2' }]))
      .toEqual([app, { ...app, authId: 'a2' }]);
    expect(BaseApiRegAppRowsSchema.parse([])).toEqual([]);
    for (const junk of [null, 5, 'x', [1], true]) {
      expect(BaseApiRegAppRowsSchema.safeParse([app, junk]).success, String(junk)).toBe(false);
    }
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(BaseApiRegAppRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });
  it('menu: null là rỗng thật -> [], dòng rác vẫn fail, không mảng khác fail', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    // dot-2342: fixture cũ {id:'m1'} thiếu name/zt [Required]
    // lệch spec SysModuleVO — bổ sung đủ danh tính; dòng thiếu
    // name/zt nay fail-closed (xem dot2342-partial-fix294).
    const menuRow = { id: 'm1', name: 'Menu', zt: '1' };
    expect(BaseApiMenuRowsSchema.parse([menuRow])).toEqual([menuRow]);
    expect(BaseApiMenuRowsSchema.safeParse([{ id: 'm1' }]).success).toBe(false);
    expect(BaseApiMenuRowsSchema.safeParse([menuRow, null]).success).toBe(false);
    for (const bad of [undefined, {}, 'x', 5]) {
      expect(BaseApiMenuRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });
  it('bản nullable/optional ở caller giữ nguyên, dòng rác bên trong vẫn fail', () => {
    expect(BaseApiRegAppRowsSchema.nullable().optional().parse(null)).toBeNull();
    expect(BaseApiRegAppRowsSchema.nullable().optional().parse(undefined)).toBeUndefined();
    expect(BaseApiRegAppRowsSchema.nullable().safeParse([null, { a: 1 }]).success).toBe(false);
  });
  it('baseapi không còn lọc lặng/passthrough trần', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('z.array(z.object({}).passthrough())');
    expect(src).not.toContain('rows.filter(');
    expect(src).toContain('BaseApiMenuRowsSchema');
  });
});
