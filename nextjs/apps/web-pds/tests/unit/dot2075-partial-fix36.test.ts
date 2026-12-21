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
    // dot-2302: Medicine field-level req (spec+probe) — dòng đủ
    // field bắt buộc, 0 thật giữ nguyên.
    expect(MedicineSchema.parse({
      ypId: 0, ypCode: 'true', ypmc: 'A', py: 'a', zxdw: 'vien',
      lsj: 0, djdw: 'hop', bzs: 1, bzdw: 'hop', zt: '1',
      ybbz: '1', dlCode: '01', zfxz: '1', zfbl: 0.5,
    })).toMatchObject({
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
    // dot-2302: sai kiểu field bắt buộc Medicine/PharmacyDept
    // fail-closed thay nuốt null (khóa đầy đủ ở dot2302).
    expect(MedicineSchema.safeParse({ ypId: NaN, ypCode: true, lsj: Infinity, zt: false }).success).toBe(false);
    expect(PharmacyDeptSchema.safeParse({ yfbmId: -Infinity, mzzybz: true, yjbmjb: '2' }).success).toBe(false);
  });

  it('object/mảng thành null thay vỡ danh sách; null/thiếu giữ nguyên', () => {
    const row = SysItemDetailSchema.parse({ name: ['A'], code: { v: 1 }, zt: ['1'] });
    expect(row).toMatchObject({ name: null, code: null, zt: null });
    expect(SysUserRowSchema.parse({ gh: ['000000'], zt: { v: 1 }, name: null })).toMatchObject({
      gh: null, zt: null, name: null,
    });
    // dot-2302: dòng {} Medicine fail-closed (thiếu field bắt buộc).
    expect(MedicineSchema.safeParse({}).success).toBe(false);
  });
});
