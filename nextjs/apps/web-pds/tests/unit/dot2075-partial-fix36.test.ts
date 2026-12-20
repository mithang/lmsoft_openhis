import { describe, expect, it } from 'vitest';
import { SysItemDetailSchema } from '@/lib/catalog';
import { MedicineSchema, PharmacyDeptSchema } from '@/lib/pds-api';
import { SysUserRowSchema } from '@/lib/users';

/**
 * dot-2075 partial-fix36 (mẫu dot-2073/2074): looseStr/optStr/
 * nullableStr/Num PDS từng cho Infinity/NaN qua thành mã/giá tồn giả,
 * bool thành mã ở field không phải cờ, object/mảng ném vỡ cả danh
 * sách. Nay chỉ chuỗi thật (nguyên văn) + số hữu hạn qua; sai kiểu
 * thành null. zt user bool .NET thật vẫn giữ.
 */
describe('dot-2075 pds loose/nullable guard', () => {
  it('giá trị thật giữ nguyên: code/zt chuỗi, giá 0, zt user bool', () => {
    expect(SysItemDetailSchema.parse({ name: 'Infinity', code: '001', zt: '1' })).toMatchObject({
      name: 'Infinity', code: '001', zt: '1',
    });
    expect(MedicineSchema.parse({ ypId: 0, ypCode: 'true', lsj: 0, zfbl: 0.5, zt: '1' })).toMatchObject({
      ypId: 0, ypCode: 'true', lsj: 0, zfbl: 0.5, zt: '1',
    });
    expect(SysUserRowSchema.parse({ gh: 7, name: 'DS A', zt: true, locked: false })).toMatchObject({
      gh: '7', name: 'DS A', zt: true, locked: false,
    });
  });

  it('bool/Infinity/NaN ở mã/tên/số thành null, không thành giả', () => {
    expect(SysItemDetailSchema.parse({ name: true, code: false, zt: Infinity })).toMatchObject({
      name: null, code: null, zt: null,
    });
    expect(MedicineSchema.parse({ ypId: NaN, ypCode: true, lsj: Infinity, zt: false })).toMatchObject({
      ypId: null, ypCode: null, lsj: null, zt: null,
    });
    expect(PharmacyDeptSchema.parse({ yfbmId: -Infinity, mzzybz: true, yjbmjb: '2' })).toMatchObject({
      yfbmId: null, mzzybz: null, yjbmjb: null,
    });
  });

  it('object/mảng thành null thay vỡ danh sách; null/thiếu giữ nguyên', () => {
    const row = SysItemDetailSchema.parse({ name: ['A'], code: { v: 1 }, zt: ['1'] });
    expect(row).toMatchObject({ name: null, code: null, zt: null });
    expect(SysUserRowSchema.parse({ gh: ['000000'], zt: { v: 1 }, name: null })).toMatchObject({
      gh: null, zt: null, name: null,
    });
    expect(MedicineSchema.parse({}).ypCode).toBeUndefined();
  });
});
