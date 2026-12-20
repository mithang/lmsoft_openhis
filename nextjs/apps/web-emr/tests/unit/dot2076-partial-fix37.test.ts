import { describe, expect, it } from 'vitest';
import { DepartSchema } from '@/lib/catalog';
import { SysUserRowSchema } from '@/lib/users';
import { EmrContentSchema, EmrPagedSchema } from '@/lib/emr-api';
import { MenuNodeSchema } from '@/lib/menu';

/**
 * dot-2076 partial-fix37: optBool naive + inline zod nullable còn sót
 * (residual verify71). Bool .NET thật + cờ vendor 1/0 giữ semantics;
 * 'true'/'false'/Infinity/NaN/object/mảng -> null (không rõ), không
 * ném vỡ danh sách, không thành cờ/mã/tổng giả. Null/thiếu giữ nguyên.
 */
describe('dot-2076 emr optBool + inline nullable guard', () => {
  it('locked/yjbz bool/1/0 giữ, rác thành null', () => {
    expect(SysUserRowSchema.parse({ locked: true }).locked).toBe(true);
    expect(SysUserRowSchema.parse({ locked: false }).locked).toBe(false);
    expect(SysUserRowSchema.parse({ locked: 1 }).locked).toBe(true);
    expect(SysUserRowSchema.parse({ locked: '0' }).locked).toBe(false);
    expect(SysUserRowSchema.parse({ locked: null }).locked).toBeNull();
    expect(SysUserRowSchema.parse({}).locked).toBeUndefined();
    for (const bad of ['true', 'false', Infinity, NaN, 2, {}, [true]]) {
      expect(SysUserRowSchema.parse({ locked: bad }).locked).toBeNull();
    }
    expect(DepartSchema.parse({ yjbz: true }).yjbz).toBe(true);
    expect(DepartSchema.parse({ yjbz: 'false' }).yjbz).toBeNull();
  });
  it('EmrPaged rác lùi fallback; html không phải chuỗi thành rỗng', () => {
    expect(EmrPagedSchema.parse({ rows: [{ a: 1 }], total: Infinity, page: {}, records: '3' }))
      .toMatchObject({ total: 1, page: 1, records: 1 });
    expect(EmrContentSchema.parse({ html: '<p>x</p>' }).html).toBe('<p>x</p>');
    expect(EmrContentSchema.parse({ html: {} }).html).toBe('');
    expect(EmrContentSchema.parse({ html: true }).html).toBe('');
  });
  it('menu optional sai kiểu thành null, px Infinity thành null', () => {
    expect(MenuNodeSchema.parse({ id: '1', name: 'M', parentId: 9, urlAddress: {}, px: Infinity, zt: 1 }))
      .toMatchObject({ parentId: '9', urlAddress: null, px: null, zt: '1' });
  });
});
