import { describe, expect, it } from 'vitest';
import {
  validateSysNationSubmit,
  validateSysNationalitySubmit,
} from '@/lib/sys-nation-nationality';
import { validateSysTCMSyndromeSubmit } from '@/lib/sys-tcm-syndrome-submit';
import { validateRehabChargeClassificationSubmit } from '@/lib/rehab-charge-classification';

/**
 * dot-2748 review136 slice4 X-22 (sau dot-2742 medicine): họ
 * sys-nation/nationality + sys-tcm-syndrome + rehab-charge-
 * classification own-code/py (tcm thêm wb Mã Wubi) chưa gọi
 * isBadKeyText ở validator base; tier1 strict chỉ fk-check
 * own-code, py/wb khai 'text' nên mã đầu chữ/Wubi rác
 * (whitespace nội bộ/phẩy/ẩn/bidi/fullwidth/hỏng) qua cả hai
 * lớp, tạo bản ghi lưới/selector tìm theo py không tham chiếu
 * nổi. Senior tự approve (Planning→Review): py/wb là mã tra
 * cứu như ward dot-2728 nên fail-closed cùng own-code; tên có
 * khoảng trắng, xóa-chủ-đích wb rỗng (tcm) và px/zt rỗng
 * (= vắng mặt) giữ nguyên, không đổi flow/nhãn/nghiệp vụ.
 */
const BAD = [
  'DT 01',
  'DT,01',
  'DT\u206001',
  'ＤＴ０１',
  'DT\u202e01',
  'DT\u200b01',
  '&nbsp;',
  'DT\ufffd01',
  'DT\ud80001',
];

describe('dot-2748 X-22 own-code/py nation/nationality/tcm/rehab-class', () => {
  it('nation: mzCode/py mã rác bị chặn, tên khoảng trắng + px/zt rỗng qua', () => {
    const base = { mzmc: 'Dân tộc mẫu', mzCode: 'DT-01', py: 'DTM' };
    for (const bad of BAD) {
      expect(validateSysNationSubmit({ entity: { ...base, mzCode: bad } })).toBe(
        'Trường Mã không hợp lệ',
      );
      expect(validateSysNationSubmit({ entity: { ...base, py: bad } })).toBe(
        'Trường Mã đầu chữ không hợp lệ',
      );
    }
    const payload: Record<string, unknown> = {
      entity: { ...base, px: '', zt: '' },
    };
    expect(validateSysNationSubmit(payload)).toBeNull();
    expect(payload.entity).not.toHaveProperty('px');
    expect(payload.entity).not.toHaveProperty('zt');
    expect(
      validateSysNationSubmit({ keyValue: 1, entity: { PY: 'ＤＴＭ' } }),
    ).toBe('Trường Mã đầu chữ không hợp lệ');
  });

  it('nationality: gjCode/py mã rác bị chặn, tên khoảng trắng + px/zt rỗng qua', () => {
    const base = { gjmc: 'Quốc tịch mẫu', gjCode: 'QT-01', py: 'QTM' };
    for (const bad of BAD) {
      expect(
        validateSysNationalitySubmit({ entity: { ...base, gjCode: bad } }),
      ).toBe('Trường Mã không hợp lệ');
      expect(
        validateSysNationalitySubmit({ entity: { ...base, py: bad } }),
      ).toBe('Trường Mã đầu chữ không hợp lệ');
    }
    const payload: Record<string, unknown> = {
      entity: { ...base, px: '', zt: '' },
    };
    expect(validateSysNationalitySubmit(payload)).toBeNull();
    expect(payload.entity).not.toHaveProperty('px');
    expect(payload.entity).not.toHaveProperty('zt');
  });

  it('tcm: zhCode/py/wb mã rác bị chặn, tên khoảng trắng + wb/px/zt rỗng qua', () => {
    const base = { zhmc: 'Chứng hậu mẫu', zhCode: 'ZH-01', py: 'CHM', wb: 'CHM' };
    for (const bad of BAD) {
      expect(
        validateSysTCMSyndromeSubmit({ entity: { ...base, zhCode: bad } }),
      ).toBe('Trường Mã không hợp lệ');
      expect(
        validateSysTCMSyndromeSubmit({ entity: { ...base, py: bad } }),
      ).toBe('Trường Mã đầu chữ không hợp lệ');
      expect(
        validateSysTCMSyndromeSubmit({ entity: { ...base, wb: bad } }),
      ).toBe('Trường Mã Wubi không hợp lệ');
    }
    // wb rỗng = xóa chủ đích như form gốc; px/zt rỗng = vắng mặt.
    const payload: Record<string, unknown> = {
      entity: { ...base, wb: '', px: '', zt: '' },
    };
    expect(validateSysTCMSyndromeSubmit(payload)).toBeNull();
    expect((payload.entity as Record<string, unknown>).wb).toBe('');
    expect(payload.entity).not.toHaveProperty('px');
    expect(payload.entity).not.toHaveProperty('zt');
    expect(
      validateSysTCMSyndromeSubmit({ keyValue: 1, entity: { py: 'C HM' } }),
    ).toBe('Trường Mã đầu chữ không hợp lệ');
  });

  it('rehab-class: Code/py mã rác bị chặn, tên khoảng trắng + px/zt rỗng qua', () => {
    const base = { Name: 'Phân loại phí mẫu', Code: 'PL-01', py: 'PLPM' };
    for (const bad of BAD) {
      expect(
        validateRehabChargeClassificationSubmit({
          entity: { ...base, Code: bad },
        }),
      ).toBe('Trường Mã không hợp lệ');
      expect(
        validateRehabChargeClassificationSubmit({
          entity: { ...base, py: bad },
        }),
      ).toBe('Trường Mã đầu chữ không hợp lệ');
    }
    const payload: Record<string, unknown> = {
      entity: { ...base, px: '', zt: '' },
    };
    expect(validateRehabChargeClassificationSubmit(payload)).toBeNull();
    expect(payload.entity).not.toHaveProperty('px');
    expect(payload.entity).not.toHaveProperty('zt');
    expect(
      validateRehabChargeClassificationSubmit({
        keyValue: 'abc',
        entity: { py: 'PL,PM' },
      }),
    ).toBe('Trường Mã đầu chữ không hợp lệ');
  });
});
