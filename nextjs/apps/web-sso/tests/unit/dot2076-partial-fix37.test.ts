import { describe, expect, it } from 'vitest';
import { MenuNodeSchema, normalizeSysUser } from '@/lib/menu-admin';

/**
 * dot-2076 partial-fix37: optBool naive + inline zod nullable còn sót
 * (residual verify71). Bool .NET thật + cờ vendor 1/0 giữ semantics;
 * 'true'/'false'/Infinity/NaN/object/mảng -> null (không rõ), không
 * ném vỡ danh sách, không thành cờ/mã/tổng giả. Null/thiếu giữ nguyên.
 */
describe('dot-2076 sso menu/user nullable guard', () => {
  it('locked bool/1/0 giữ, rác thành null; mã số thành chuỗi', () => {
    const base = { id: 'u1', account: '000000' };
    expect(normalizeSysUser({ ...base, locked: true }).locked).toBe(true);
    expect(normalizeSysUser({ ...base, locked: 1 }).locked).toBe(true);
    expect(normalizeSysUser({ ...base, locked: 'true' }).locked).toBeNull();
    expect(normalizeSysUser({ ...base, locked: {}, gh: 7, zt: true }))
      .toMatchObject({ locked: null, gh: '7', zt: null });
  });
  it('menu optional sai kiểu thành null', () => {
    expect(MenuNodeSchema.parse({ id: '1', name: 'M', parentId: {}, px: Infinity, zt: 0 }))
      .toMatchObject({ parentId: null, px: null, zt: '0' });
  });
});
