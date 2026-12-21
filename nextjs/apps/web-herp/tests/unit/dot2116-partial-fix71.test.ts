import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema, BaseApiRegAppRowsSchema } from '@/lib/baseapi';

// dot-2116 (partial-fix71) loc lang dong rac menu/ung dung da bi
// dao o dot-2236 (partial-fix188): spec .NET List<SysModuleVO>/
// List<AuthAppVO> (HIS.BaseAPI SystemController.cs:45,148) phan tu
// luon object VO — dong rac fail-closed, rieng menu Data=null +
// SUCCESS la rong that -> [] (cs:52). Chi tiet spec o
// dot2236-partial-fix188.test.ts.
describe('dot-2116 web-herp baseapi rows guard (partial-fix71, dao dot-2236)', () => {
  it('dong rac fail-closed, dong object that + [] giu nguyen', () => {
    // dot-2350: fixture cũ {id} thiếu danh tính AuthAppVO
    // theo spec -> dòng đủ authId/appId/appName/domain;
    // {id:'1'} nay fail-closed (chi tiết
    // dot2350-partial-fix302.test.ts).
    const app = { authId: 'a1', appId: 'Herp', appName: 'Vat tu', domain: '' };
    expect(BaseApiRegAppRowsSchema.parse([app])).toEqual([app]);
    expect(BaseApiRegAppRowsSchema.parse([])).toEqual([]);
    for (const bad of [null, undefined, {}, 'x', 5, [null], [{ id: '1' }], [app, 5], [[1]]]) {
      expect(BaseApiRegAppRowsSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });
  it('menu null rong that -> [], dong rac van fail', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    // dot-2340: fixture cũ {a:1} thiếu id/name/zt [Required]
    // theo spec SysModuleVO -> dòng đủ danh tính; {a:1} nay
    // fail-closed (chi tiết dot2340-partial-fix292.test.ts).
    const row = { id: 'm1', name: 'Menu', zt: '1' };
    expect(BaseApiMenuRowsSchema.parse([row])).toEqual([row]);
    expect(BaseApiMenuRowsSchema.safeParse([{ a: 1 }]).success).toBe(false);
    expect(BaseApiMenuRowsSchema.safeParse([null, row]).success).toBe(false);
  });
  it('baseapi khong con mang object-rong passthrough tran', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('z.array(z.object({}).passthrough())');
  });
});
