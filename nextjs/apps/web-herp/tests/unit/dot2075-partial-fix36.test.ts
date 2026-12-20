import { describe, expect, it } from 'vitest';
import { SysUserRowSchema } from '@/lib/users';

/**
 * dot-2075 partial-fix36 (mẫu dot-2073/2074): optStr/looseStr users
 * Herp từng cho Infinity/NaN qua thành mã/tên giả, bool thành mã,
 * object/mảng ném vỡ cả danh sách user. Nay chỉ chuỗi thật (nguyên
 * văn) + số hữu hạn qua; sai kiểu thành null. zt bool .NET giữ.
 */
describe('dot-2075 herp users guard', () => {
  it('giá trị thật giữ nguyên: gh số→chuỗi, zt/locked bool', () => {
    expect(SysUserRowSchema.parse({ gh: 7, name: 'Infinity', zt: false, locked: true })).toMatchObject({
      gh: '7', name: 'Infinity', zt: false, locked: true,
    });
    expect(SysUserRowSchema.parse({ gh: '000000', zt: '1' })).toMatchObject({ gh: '000000', zt: '1' });
  });

  it('bool/Infinity/NaN/object/mảng thành null; null/thiếu giữ nguyên', () => {
    expect(SysUserRowSchema.parse({ gh: true, name: Infinity, zt: NaN })).toMatchObject({
      gh: null, name: null, zt: null,
    });
    const row = SysUserRowSchema.parse({ gh: ['000000'], name: { v: 1 }, zt: ['1'], account: null });
    expect(row).toMatchObject({ gh: null, name: null, zt: null, account: null });
    expect(row.departmentCode).toBeUndefined();
  });
});
