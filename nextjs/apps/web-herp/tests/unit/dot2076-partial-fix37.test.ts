import { describe, expect, it } from 'vitest';
import { SysUserRowSchema } from '@/lib/users';
import { HerpPagedSchema } from '@/lib/herp-api';

/**
 * dot-2076 partial-fix37: optBool naive + inline zod nullable còn sót
 * (residual verify71). Bool .NET thật + cờ vendor 1/0 giữ semantics;
 * 'true'/'false'/Infinity/NaN/object/mảng -> null (không rõ), không
 * ném vỡ danh sách, không thành cờ/mã/tổng giả. Null/thiếu giữ nguyên.
 */
describe('dot-2076 web-herp optBool guard', () => {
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
  it('HerpPaged total/page/records rác lùi fallback, không Infinity giả', () => {
    expect(HerpPagedSchema.parse({ rows: [{ a: 1 }], total: 5, page: 2, records: 5 }))
      .toMatchObject({ total: 5, page: 2, records: 5 });
    expect(HerpPagedSchema.parse({ rows: [{ a: 1 }], total: Infinity, page: '2', records: {} }))
      .toMatchObject({ total: 1, page: 1, records: 1 });
    expect(HerpPagedSchema.parse({ rows: [], total: -3, page: 0, records: 2.5 }))
      .toMatchObject({ total: 0, page: 1, records: 0 });
  });
});
