import { describe, expect, it } from 'vitest';
import { SysUserRowSchema } from '@/lib/users';
import { MenuNodeSchema } from '@/lib/menu';

/**
 * dot-2076 partial-fix37: optBool naive + inline zod nullable còn sót
 * (residual verify71). Bool .NET thật + cờ vendor 1/0 giữ semantics;
 * 'true'/'false'/Infinity/NaN/object/mảng -> null (không rõ), không
 * ném vỡ danh sách, không thành cờ/mã/tổng giả. Null/thiếu giữ nguyên.
 */
describe('dot-2076 web-pds optBool + menu nullable guard', () => {
  it('locked bool/1/0 giữ, rác thành null', () => {
    expect(SysUserRowSchema.parse({ locked: true }).locked).toBe(true);
    expect(SysUserRowSchema.parse({ locked: false }).locked).toBe(false);
    expect(SysUserRowSchema.parse({ locked: 1 }).locked).toBe(true);
    expect(SysUserRowSchema.parse({ locked: '0' }).locked).toBe(false);
    expect(SysUserRowSchema.parse({ locked: null }).locked).toBeNull();
    expect(SysUserRowSchema.parse({}).locked).toBeUndefined();
    for (const bad of ['true', 'false', Infinity, NaN, 2, {}, [true]]) {
      expect(SysUserRowSchema.parse({ locked: bad }).locked).toBeNull();
    }
  });
  it('menu optional sai kiểu thành null, giá trị thật giữ', () => {
    expect(MenuNodeSchema.parse({ id: '1', name: 'M', code: 12, urlAddress: '/x', px: 3, zt: '1' }))
      .toMatchObject({ code: '12', urlAddress: '/x', px: 3, zt: '1' });
    expect(MenuNodeSchema.parse({ id: '1', name: 'M', code: true, icon: [], px: '3', zt: {} }))
      .toMatchObject({ code: null, icon: null, px: null, zt: null });
  });
});
