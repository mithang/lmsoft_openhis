import { describe, expect, it } from 'vitest';
import { ChargeItemSchema, HisDoctorSchema } from '@/lib/manage-api';
import { SysUserRowSchema } from '@/lib/users';

/**
 * dot-2074 partial-fix35 (verify70, mẫu dot-2073 nullableStr):
 * nullableStr/optNum OR từng cho Infinity/NaN qua thành mã/giá/tỉ lệ
 * giả, bool/object/mảng ném vỡ cả danh sách hạng mục phí vì 1 dòng;
 * looseStr/optStr users tương tự. Nay chỉ chuỗi thật (nguyên văn, kể
 * cả 'Infinity'/'true') + số hữu hạn qua, sai kiểu thành null; zt
 * bool .NET thật vẫn giữ (userZtSuffix/ztLabel phân xử).
 */
describe('dot-2074 OR nullable/loose guard', () => {
  it('giá trị thật giữ nguyên: mã chuỗi, giá/tỉ lệ 0, zt bool', () => {
    expect(
      ChargeItemSchema.parse({ sfxmId: 0, sfxmCode: 'Infinity', sfxmmc: 'true', dj: 0, zfbl: 0.5 }),
    ).toMatchObject({ sfxmId: 0, sfxmCode: 'Infinity', sfxmmc: 'true', dj: 0, zfbl: 0.5 });
    expect(HisDoctorSchema.parse({ RYDM: 123, RYXM: 'BS A' })).toMatchObject({ RYDM: '123', RYXM: 'BS A' });
    expect(SysUserRowSchema.parse({ gh: 7, name: 'BS A', zt: true, locked: false })).toMatchObject({
      gh: '7',
      name: 'BS A',
      zt: true,
      locked: false,
    });
  });

  it('bool/Infinity/NaN thành null, không thành mã/giá giả', () => {
    expect(
      ChargeItemSchema.parse({ sfxmId: Infinity, sfxmCode: true, sfxmmc: false, dj: NaN, zfbl: -Infinity }),
    ).toMatchObject({ sfxmId: null, sfxmCode: null, sfxmmc: null, dj: null, zfbl: null });
    expect(SysUserRowSchema.parse({ gh: true, name: Infinity, zt: NaN })).toMatchObject({
      gh: null,
      name: null,
      zt: null,
    });
  });

  it('object/mảng thành null thay vỡ danh sách; null/thiếu giữ nguyên', () => {
    const row = ChargeItemSchema.parse({ sfxmCode: ['SF01'], sfxmmc: { toString: () => 'Phí' }, dj: '5000' });
    expect(row).toMatchObject({ sfxmCode: null, sfxmmc: null, dj: null });
    expect(row.py).toBeUndefined();
    expect(SysUserRowSchema.parse({ gh: ['000000'], zt: ['1'], name: null })).toMatchObject({
      gh: null,
      zt: null,
      name: null,
    });
  });
});
