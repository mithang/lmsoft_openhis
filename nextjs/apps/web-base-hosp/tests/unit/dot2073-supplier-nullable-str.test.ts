import { describe, expect, it } from 'vitest';
import { SupplierSchema } from '@/lib/hosp-api';

/**
 * dot-2073 (verify68 residual): nullableStr nhà cung cấp từng
 * String(v) mọi bool/số — gysCode=true thành mã 'true' khớp giả
 * SupplierDetail, gysId=Infinity/NaN thành 'Infinity'/'NaN' hiện thô.
 * Chỉ chuỗi thật (nguyên văn, kể cả 'Infinity'/'true') + số hữu hạn
 * (gysId int probe B2, kể cả 0) mới thành chuỗi; bool/không hữu hạn/
 * object/mảng thành null (thiếu) như CIS dot-1662/1775, không vỡ list.
 */
describe('dot-2073 SupplierSchema nullableStr guard', () => {
  it('dòng thật giữ nguyên: gysId int→chuỗi, mã/tên/py nguyên văn', () => {
    expect(
      SupplierSchema.parse({ gysId: 3526, gysCode: '00000030', gysmc: 'NCC A', py: 'XX' }),
    ).toMatchObject({ gysId: '3526', gysCode: '00000030', gysmc: 'NCC A', py: 'XX' });
    expect(SupplierSchema.parse({ gysId: 0, gysCode: 'Infinity', gysmc: 'true', py: ' 3 ' })).toMatchObject({
      gysId: '0',
      gysCode: 'Infinity',
      gysmc: 'true',
      py: ' 3 ',
    });
  });

  it('bool/Infinity/NaN không thành mã/tên giả', () => {
    const row = SupplierSchema.parse({ gysId: Infinity, gysCode: true, gysmc: false, py: NaN });
    expect(row).toMatchObject({ gysId: null, gysCode: null, gysmc: null, py: null });
    expect(SupplierSchema.parse({ gysId: -Infinity }).gysId).toBeNull();
  });

  it('object/mảng thành null thay vỡ cả danh sách; null/thiếu giữ nguyên', () => {
    const row = SupplierSchema.parse({ gysId: ['3526'], gysCode: { toString: () => '00000030' }, gysmc: null });
    expect(row.gysId).toBeNull();
    expect(row.gysCode).toBeNull();
    expect(row.gysmc).toBeNull();
    expect(row.py).toBeUndefined();
  });
});
