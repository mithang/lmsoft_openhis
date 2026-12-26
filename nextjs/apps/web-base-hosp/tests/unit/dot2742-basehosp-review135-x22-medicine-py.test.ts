import { describe, expect, it } from 'vitest';
import { validateSysMedicineClassificationSubmit } from '@/lib/sys-medicine-classification';
import { validateSysMedicineUsageSubmit } from '@/lib/sys-medicine-usage';
import { validateSysMedicineFormulationSubmit } from '@/lib/sys-medicine-formulation';

/**
 * dot-2742 review135 slice4 X-22 (sau dot-2736 supplier/
 * pharmacy-dept/dl-category): họ sys-medicine-classification/
 * usage/formulation own-code/py chưa gọi isBadKeyText ở
 * validator base; tier1 catalog strict chỉ fk-check own-code,
 * py khai 'text' nên mã đầu chữ rác (whitespace nội bộ/phẩy/
 * ẩn/bidi/fullwidth/hỏng) qua cả hai lớp, tạo bản ghi lưới/
 * selector tìm theo py không tham chiếu nổi. Senior tự approve
 * (Planning→Review): py là mã tra cứu như ward dot-2728 nên
 * fail-closed cùng own-code; tên/ghi chú có khoảng trắng và
 * xóa-chủ-đích px/zt rỗng (= vắng mặt) giữ nguyên, không đổi
 * flow/nhãn/nghiệp vụ.
 */
const BAD = [
  'YP 01',
  'YP,01',
  'YP\u206001',
  'ＹＰ０１',
  'YP\u202e01',
  'YP\u200b01',
  '&nbsp;',
  'YP\ufffd01',
  'YP\ud80001',
];

describe('dot-2742 X-22 own-code/py medicine classification/usage/formulation', () => {
  it('classification: ypflCode/py mã rác bị chặn, tên/bz khoảng trắng + px/zt rỗng qua', () => {
    const base = {
      ypflmc: 'Phân loại thuốc mẫu',
      ypflCode: 'PL-01',
      py: 'PLTM',
      bz: 'Ghi chú có khoảng trắng, dấu phẩy',
    };
    for (const bad of BAD) {
      expect(
        validateSysMedicineClassificationSubmit({
          entity: { ...base, ypflCode: bad },
        }),
      ).toBe('Trường Mã không hợp lệ');
      expect(
        validateSysMedicineClassificationSubmit({
          entity: { ...base, py: bad },
        }),
      ).toBe('Trường Mã đầu chữ không hợp lệ');
    }
    const payload: Record<string, unknown> = {
      entity: { ...base, px: '', zt: '' },
    };
    expect(validateSysMedicineClassificationSubmit(payload)).toBeNull();
    expect(payload.entity).not.toHaveProperty('px');
    expect(payload.entity).not.toHaveProperty('zt');
    expect(
      validateSysMedicineClassificationSubmit({
        keyValue: 1,
        entity: { PY: 'ＰＬＴＭ' },
      }),
    ).toBe('Trường Mã đầu chữ không hợp lệ');
  });

  it('usage: yfCode/py mã rác bị chặn, tên khoảng trắng + px/zt rỗng qua', () => {
    const base = {
      yfmc: 'Uống sau ăn',
      yfCode: 'YF-01',
      py: 'USA',
      yplx: '1',
    };
    for (const bad of BAD) {
      expect(
        validateSysMedicineUsageSubmit({ entity: { ...base, yfCode: bad } }),
      ).toBe('Trường Mã không hợp lệ');
      expect(
        validateSysMedicineUsageSubmit({ entity: { ...base, py: bad } }),
      ).toBe('Trường Mã đầu chữ không hợp lệ');
    }
    const payload: Record<string, unknown> = {
      entity: { ...base, px: '', zt: '' },
    };
    expect(validateSysMedicineUsageSubmit(payload)).toBeNull();
    expect(payload.entity).not.toHaveProperty('px');
    expect(payload.entity).not.toHaveProperty('zt');
    expect(
      validateSysMedicineUsageSubmit({ yfId: 1, entity: { py: 'U SA' } }),
    ).toBe('Trường Mã đầu chữ không hợp lệ');
  });

  it('formulation: jxCode/py mã rác bị chặn, tên khoảng trắng + px/zt rỗng qua', () => {
    const base = { jxmc: 'Viên nén bao phim', jxCode: 'JX-01', py: 'VNBP' };
    for (const bad of BAD) {
      expect(
        validateSysMedicineFormulationSubmit({
          entity: { ...base, jxCode: bad },
        }),
      ).toBe('Trường Mã không hợp lệ');
      expect(
        validateSysMedicineFormulationSubmit({
          entity: { ...base, py: bad },
        }),
      ).toBe('Trường Mã đầu chữ không hợp lệ');
    }
    const payload: Record<string, unknown> = {
      entity: { ...base, px: '', zt: '' },
    };
    expect(validateSysMedicineFormulationSubmit(payload)).toBeNull();
    expect(payload.entity).not.toHaveProperty('px');
    expect(payload.entity).not.toHaveProperty('zt');
    expect(
      validateSysMedicineFormulationSubmit({
        keyValue: 1,
        entity: { jxCode: 'JX,01' },
      }),
    ).toBe('Trường Mã không hợp lệ');
  });
});
