import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiMenuRowsSchema, BaseApiRegAppRowsSchema } from '@/lib/baseapi';

// dot-2116 (partial-fix71) loc dong rac lang; dot-2287
// (partial-fix239) dao sang strict-record fail-closed theo spec:
// phan tu List<SysModuleVO>/List<AuthAppVO> luon object VO, dong
// rac kem SUCCESS la lech spec, khong loc lang thanh danh sach
// thieu gia. GetSysUserPage nay dung SysUserSvcPageSchema rieng.
// dot-2359 (partial-fix311): record long cuoi cung (GetRegAppList)
// siet typed AuthAppRowSchema 6/6, BaseApiRowsSchema go han;
// fixture {id} cu lech spec cap nhat thanh dong AuthApp du danh
// tinh, domain/host trang that giu nguyen.
const good = { authId: 'a1', appId: 'His.SSO', appName: 'SSO', domain: '', host: '', authType: 1 };
describe('dot-2116 web-sso baseapi rows guard (partial-fix71)', () => {
  it('strict typed: dong that giu nguyen, 1 dong rac/thieu danh tinh fail toan bo', () => {
    expect(BaseApiRegAppRowsSchema.parse([good, { ...good, authId: 'a2' }]))
      .toEqual([good, { ...good, authId: 'a2' }]);
    for (const junk of [null, 5, 'x', [1], true, { id: '1' }, {}]) {
      expect(BaseApiRegAppRowsSchema.safeParse([good, junk]).success).toBe(false);
    }
    expect(BaseApiRegAppRowsSchema.parse([])).toEqual([]);
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(BaseApiRegAppRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });
  it('ban nullable (menu rong that) giu nguyen, dong rac van fail', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([{ id: 'm1', name: 'Menu', zt: '1' }]))
      .toEqual([{ id: 'm1', name: 'Menu', zt: '1' }]);
    expect(BaseApiMenuRowsSchema.safeParse([null, { id: 'm1', name: 'Menu', zt: '1' }]).success).toBe(false);
  });
  it('baseapi khong con mang object-rong/record long passthrough tran', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).not.toContain('z.array(z.object({}).passthrough())');
    expect(src).not.toContain('z.record(z.string(), z.unknown())');
    expect(src).not.toContain('BaseApiRowsSchema');
  });
});
