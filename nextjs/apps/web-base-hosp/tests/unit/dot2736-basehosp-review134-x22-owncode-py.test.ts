import { describe, expect, it } from 'vitest';
import { validateMedicineSupplierSubmit } from '@/lib/medicine-supplier-submit';
import { validatePharmacyDepartmentSubmit } from '@/lib/pharmacy-department';
import {
  validateSysAgriInsuranceChargeCategorySubmit,
  validateSysMedicalRecordChargeCategorySubmit,
} from '@/lib/sys-dl-category-submit';

/**
 * dot-2736 review134 slice4 X-22/X-23 (sau dot-2728 duty/ward/
 * sys-global/pharmacy-window): họ medicine-supplier/pharmacy-
 * department/sys-dl-category own-code/FK/py chưa gọi
 * isBadKeyText ở validator base; tier1 core/catalog strict chỉ
 * fk-check own-code/FK, py khai 'text' nên mã đầu chữ rác
 * (whitespace nội bộ/phẩy/ẩn/bidi/fullwidth/hỏng) qua cả hai
 * lớp, tạo bản ghi Index tìm Mã đầu chữ không selector nào
 * tham chiếu nổi. Senior tự approve (Planning→Review): py là
 * mã tra cứu như ward dot-2728 nên fail-closed cùng own-code/
 * FK; tên/địa chỉ/điện thoại có khoảng trắng và xóa-chủ-đích
 * trường tùy chọn rỗng giữ nguyên, không đổi flow/nhãn.
 */
const BAD = [
  'NCC 01',
  'NCC,01',
  'NCC\u206001',
  'ＮＣＣ０１',
  'NCC\u202e01',
  'NCC\u200b01',
  '&nbsp;',
  'NCC\ufffd01',
  'NCC\ud80001',
];

describe('dot-2736 X-22 own-code/FK/py supplier/pharmacy-dept/dl-category', () => {
  it('medicine-supplier: gysCode/py mã rác bị chặn, tên/địa chỉ/điện thoại + xóa bz qua', () => {
    const base = {
      gysmc: 'Công ty Dược phẩm Mẫu',
      gysCode: 'NCC-01',
      Dz: 'Số 1, Đường Mẫu, Quận 1',
      Lxdh: '090 123 4567',
      py: 'CTDPM',
    };
    for (const bad of BAD) {
      expect(
        validateMedicineSupplierSubmit({ entity: { ...base, gysCode: bad } }),
      ).toBe('Trường Mã không hợp lệ');
      expect(
        validateMedicineSupplierSubmit({ entity: { ...base, py: bad } }),
      ).toBe('Trường Mã đầu chữ không hợp lệ');
    }
    expect(
      validateMedicineSupplierSubmit({ entity: { ...base, Bz: '' } }),
    ).toBeNull();
    expect(
      validateMedicineSupplierSubmit({
        keyValue: 1,
        entity: { py: 'ＣＴＤＰＭ' },
      }),
    ).toBe('Trường Mã đầu chữ không hợp lệ');
  });

  it('pharmacy-department: yfbmCode/ksCode/py mã rác bị chặn, tên có khoảng trắng qua', () => {
    const base = {
      yfbmmc: 'Khoa Dược Tổng Hợp',
      yfbmCode: 'KD01',
      ksCode: 'KS-01_2.3',
      py: 'KDTH',
      yjbmjb: '1',
      mzzybz: '0',
    };
    for (const bad of BAD) {
      expect(
        validatePharmacyDepartmentSubmit({
          entity: { ...base, yfbmCode: bad },
        }),
      ).toBe('Trường Mã không hợp lệ');
      expect(
        validatePharmacyDepartmentSubmit({ entity: { ...base, ksCode: bad } }),
      ).toBe('Trường Mã khoa tương ứng không hợp lệ');
      expect(
        validatePharmacyDepartmentSubmit({ entity: { ...base, py: bad } }),
      ).toBe('Trường Mã đầu chữ không hợp lệ');
    }
    expect(validatePharmacyDepartmentSubmit({ entity: { ...base } })).toBeNull();
    expect(
      validatePharmacyDepartmentSubmit({
        keyValue: 1,
        entity: { ksCode: 'KS 01' },
      }),
    ).toBe('Trường Mã khoa tương ứng không hợp lệ');
  });

  it('sys-dl-category (cả hai họ): dlCode/py mã rác bị chặn, tên có khoảng trắng qua', () => {
    const base = { dlmc: 'Nhóm Phí Mẫu', dlCode: 'DL-01', py: 'NPM' };
    for (const bad of BAD) {
      expect(
        validateSysAgriInsuranceChargeCategorySubmit({
          entity: { ...base, dlCode: bad, mzzybz: '0' },
        }),
      ).toBe('Trường Mã không hợp lệ');
      expect(
        validateSysAgriInsuranceChargeCategorySubmit({
          entity: { ...base, py: bad, mzzybz: '0' },
        }),
      ).toBe('Trường Mã đầu chữ không hợp lệ');
      expect(
        validateSysMedicalRecordChargeCategorySubmit({
          entity: { ...base, dlCode: bad },
        }),
      ).toBe('Trường Mã không hợp lệ');
      expect(
        validateSysMedicalRecordChargeCategorySubmit({
          entity: { ...base, py: bad },
        }),
      ).toBe('Trường Mã đầu chữ không hợp lệ');
    }
    expect(
      validateSysAgriInsuranceChargeCategorySubmit({
        entity: { ...base, mzzybz: '1' },
      }),
    ).toBeNull();
    expect(
      validateSysMedicalRecordChargeCategorySubmit({ entity: { ...base } }),
    ).toBeNull();
    expect(
      validateSysMedicalRecordChargeCategorySubmit({
        keyValue: 1,
        entity: { dlCode: 'DL,01' },
      }),
    ).toBe('Trường Mã không hợp lệ');
  });
});
