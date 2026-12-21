import { describe, expect, it } from 'vitest';
import { DepartSchema } from '@/lib/catalog';
import { SysUserRowSchema } from '@/lib/users';
import { EmrPagedSchema, EmrRecordContentSchema } from '@/lib/emr-api';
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
  it('EmrPaged rác fail-closed (dot-2220); html không phải chuỗi fail-closed (dot-2267 đảo dot-2076)', () => {
    expect(EmrPagedSchema.safeParse({ rows: [{ a: 1 }], total: Infinity, page: {}, records: '3' }).success)
      .toBe(false);
    // dot-2269: meta du 22 khoa MetaOf (rong nay fail-closed)
    expect(EmrRecordContentSchema.parse({ html: '<p>x</p>', meta: { id: 'r1', blid: 'b1', zyh: '01000', blmc: null, blbt: null, bllx: '1', mbId: null, blzt: 0, blrq: null, ysgh: null, ysxm: null, parentId: null, isParent: 0, planStu: null, doctype: 'html', creatorCode: '000000', createTime: '2026-12-15T10:00:00', lastModifierCode: null, lastModifyTime: null, blxtmc_yj: null, isLock: null, lockUserCode: null } }).html).toBe('<p>x</p>');
    expect(EmrRecordContentSchema.safeParse({ html: {}, meta: {} }).success).toBe(false);
    expect(EmrRecordContentSchema.safeParse({ html: true, meta: {} }).success).toBe(false);
  });
  it('menu optional sai kiểu thành null, px Infinity thành null', () => {
    expect(MenuNodeSchema.parse({ id: '1', name: 'M', parentId: 9, urlAddress: {}, px: Infinity, zt: 1 }))
      .toMatchObject({ parentId: '9', urlAddress: null, px: null, zt: '1' });
  });
});
