import { describe, expect, it } from 'vitest';
import { CenterPatientSchema, HisDoctorSchema } from '@/lib/manage-api';
import { SysUserRowSchema } from '@/lib/users';

/**
 * dot-2075 partial-fix36 (mẫu dot-2073/2074): nullableStr/Num/StrNum
 * manage-api + optStr/looseStr users MRQC (mrqc-api đã dot-2073) từng
 * cho Infinity/NaN qua thành mã/tổng phí giả, bool thành mã, object/
 * mảng ném vỡ cả danh sách. Nay chỉ chuỗi thật (nguyên văn) + số hữu
 * hạn qua (StrNum giữ kiểu); sai kiểu thành null. zt user bool giữ.
 */
describe('dot-2075 mrqc nullable/loose guard', () => {
  it('giá trị thật giữ nguyên: Sex/TotalFee số, mã chuỗi, zt bool', () => {
    expect(CenterPatientSchema.parse({ Zyh: '01000', Sex: 1, TotalFee: 0, Xm: 'Infinity' })).toMatchObject({
      Zyh: '01000', Sex: 1, TotalFee: 0, Xm: 'Infinity',
    });
    expect(HisDoctorSchema.parse({ RYDM: 123, RYXM: 'BS A' })).toMatchObject({ RYDM: '123', RYXM: 'BS A' });
    expect(SysUserRowSchema.parse({ gh: 7, name: 'BS A', zt: true, locked: false })).toMatchObject({
      gh: '7', name: 'BS A', zt: true, locked: false,
    });
  });

  it('bool/Infinity/NaN thành null, không thành mã/phí giả', () => {
    expect(CenterPatientSchema.parse({ Zyh: true, Sex: false, TotalFee: Infinity, Xm: NaN })).toMatchObject({
      Zyh: null, Sex: null, TotalFee: null, Xm: null,
    });
    expect(HisDoctorSchema.parse({ RYDM: true, RYXM: -Infinity })).toMatchObject({ RYDM: null, RYXM: null });
    expect(SysUserRowSchema.parse({ gh: true, name: Infinity, zt: NaN })).toMatchObject({
      gh: null, name: null, zt: null,
    });
  });

  it('object/mảng thành null thay vỡ danh sách; null/thiếu giữ nguyên', () => {
    const row = CenterPatientSchema.parse({ Zyh: ['01000'], Sex: { v: 1 }, TotalFee: [0], Xm: null });
    expect(row).toMatchObject({ Zyh: null, Sex: null, TotalFee: null, Xm: null });
    expect(row.BedCode).toBeUndefined();
  });
});
