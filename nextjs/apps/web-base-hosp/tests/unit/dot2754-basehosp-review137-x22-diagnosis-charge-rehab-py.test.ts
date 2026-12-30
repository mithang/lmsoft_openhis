import { describe, expect, it } from 'vitest';
import {
  validateSysDiagnosisSubmit,
  validateSysSurgerySubmit,
} from '@/lib/sys-diagnosis-submit';
import { validateSysChargeClassificationSubmit } from '@/lib/sys-charge-classification-submit';
import { validateRehabChargeItemSubmit } from '@/lib/rehab-charge-item';

/**
 * dot-2754 review137 slice4 X-22 (sau dot-2748 nation/tcm/
 * rehab-class): họ sys-diagnosis (chẩn đoán + phẫu thuật) +
 * sys-charge-classification + rehab-charge-item own-code/py/FK
 * chưa gọi isBadKeyText ở validator base; tier1 strict chỉ
 * fk-check own-code/FK (zdCode/icd10/icd10fjm/zdCode_yb/ssm/
 * ssm_yb/flCode/Code/sfflCode), py/wb/pym khai 'text' nên mã
 * đầu chữ/Wubi/Pinyin rác (whitespace nội bộ/phẩy/ẩn/bidi/
 * fullwidth/hỏng) qua cả hai lớp, tạo bản ghi lưới/selector
 * tìm theo py không tham chiếu nổi. Senior tự approve
 * (Planning→Review): py/wb/pym là mã tra cứu như ward
 * dot-2728 nên fail-closed cùng own-code/FK; tên có khoảng
 * trắng, xóa-chủ-đích optional rỗng/null (icd10/icd10fjm/
 * zdCode_yb/wb/ssm_yb, py phân loại phí) và px/zt rỗng
 * (= vắng mặt) giữ nguyên, không đổi flow/nhãn/nghiệp vụ.
 */
const BAD = [
  'CD 01',
  'CD,01',
  'CD\u206001',
  'ＣＤ０１',
  'CD\u202e01',
  'CD\u200b01',
  '&nbsp;',
  'CD\ufffd01',
  'CD\ud80001',
];

describe('dot-2754 X-22 own-code/py/FK diagnosis/surgery/charge-class/rehab-item', () => {
  it('diagnosis: zdCode/py/icd10/icd10fjm/zdCode_yb/wb mã rác bị chặn, tên khoảng trắng + optional rỗng/null + px/zt rỗng qua', () => {
    const base = {
      zdmc: 'Chẩn đoán mẫu',
      zdCode: 'CD-01',
      py: 'CDM',
      icd10: 'A00',
      icd10fjm: 'A00.0',
      zdCode_yb: 'YB-01',
      wb: 'CDM',
    };
    const cases: [string, string][] = [
      ['zdCode', 'Trường Mã chẩn đoán bản quốc gia lâm sàng không hợp lệ'],
      ['py', 'Trường Mã đầu chữ không hợp lệ'],
      ['icd10', 'Trường ICD10 không hợp lệ'],
      ['icd10fjm', 'Trường ICD10 Mã bổ sung không hợp lệ'],
      ['zdCode_yb', 'Trường Mã bản BHYT không hợp lệ'],
      ['wb', 'Trường Mã Wubi không hợp lệ'],
    ];
    for (const bad of BAD) {
      for (const [field, message] of cases) {
        expect(
          validateSysDiagnosisSubmit({ entity: { ...base, [field]: bad } }),
        ).toBe(message);
      }
    }
    // optional rỗng/null = xóa chủ đích như form gốc; px/zt rỗng = vắng mặt.
    const payload: Record<string, unknown> = {
      entity: {
        ...base,
        icd10: '',
        icd10fjm: null,
        zdCode_yb: '',
        wb: '',
        px: '',
        zt: '',
      },
    };
    expect(validateSysDiagnosisSubmit(payload)).toBeNull();
    const entity = payload.entity as Record<string, unknown>;
    expect(entity.icd10).toBe('');
    expect(entity.wb).toBe('');
    expect(entity).not.toHaveProperty('px');
    expect(entity).not.toHaveProperty('zt');
    expect(
      validateSysDiagnosisSubmit({ keyValue: 1, entity: { PY: 'ＣＤＭ' } }),
    ).toBe('Trường Mã đầu chữ không hợp lệ');
  });

  it('surgery: ssm/pym/ssm_yb mã rác bị chặn, tên khoảng trắng + ssm_yb rỗng/null + zt rỗng qua', () => {
    const base = {
      ssm: 'PT-01',
      ssmc: 'Phẫu thuật mẫu',
      ssjb: '2',
      sslx: '3',
      pym: 'PTM',
      ssm_yb: 'YB-01',
    };
    const cases: [string, string][] = [
      ['ssm', 'Trường Mã bản quốc gia lâm sàng không hợp lệ'],
      ['pym', 'Trường Mã đầu chữ không hợp lệ'],
      ['ssm_yb', 'Trường Mã phẫu thuật BHYT không hợp lệ'],
    ];
    for (const bad of BAD) {
      for (const [field, message] of cases) {
        expect(
          validateSysSurgerySubmit({ entity: { ...base, [field]: bad } }),
        ).toBe(message);
      }
    }
    const payload: Record<string, unknown> = {
      entity: { ...base, ssm_yb: '', zt: '' },
    };
    expect(validateSysSurgerySubmit(payload)).toBeNull();
    const entity = payload.entity as Record<string, unknown>;
    expect(entity.ssm_yb).toBe('');
    expect(entity).not.toHaveProperty('zt');
    expect(
      validateSysSurgerySubmit({
        entity: { ...base, ssm_yb: null },
      }),
    ).toBeNull();
    expect(
      validateSysSurgerySubmit({ keyValue: 1, entity: { PYM: 'P TM' } }),
    ).toBe('Trường Mã đầu chữ không hợp lệ');
  });

  it('charge-class: flCode/py mã rác bị chặn, tên khoảng trắng + py/px/zt rỗng qua', () => {
    const base = { flCode: 'PL-01', flmc: 'Phân loại phí mẫu', py: 'PLPM' };
    for (const bad of BAD) {
      expect(
        validateSysChargeClassificationSubmit({
          entity: { ...base, flCode: bad },
        }),
      ).toBe('Trường Mã phân loại không hợp lệ');
      expect(
        validateSysChargeClassificationSubmit({
          entity: { ...base, py: bad },
        }),
      ).toBe('Trường Pinyin không hợp lệ');
    }
    // py rỗng = xóa chủ đích như form gốc; px/zt rỗng = vắng mặt.
    const payload: Record<string, unknown> = {
      entity: { ...base, py: '', px: '', zt: '' },
    };
    expect(validateSysChargeClassificationSubmit(payload)).toBeNull();
    const entity = payload.entity as Record<string, unknown>;
    expect(entity.py).toBe('');
    expect(entity).not.toHaveProperty('px');
    expect(entity).not.toHaveProperty('zt');
    expect(
      validateSysChargeClassificationSubmit({
        keyValue: 1,
        entity: { PY: 'PL,PM' },
      }),
    ).toBe('Trường Pinyin không hợp lệ');
  });

  it('rehab-item: Code/py/sfflCode mã rác bị chặn, tên khoảng trắng + px/zt rỗng qua', () => {
    const base = {
      Name: 'Hạng mục phí mẫu',
      Code: 'HM-01',
      py: 'HMPM',
      sfflCode: 'PL-01',
      CollectionMethod: '1',
    };
    const cases: [string, string][] = [
      ['Code', 'Trường Mã không hợp lệ'],
      ['py', 'Trường Mã đầu chữ không hợp lệ'],
      ['sfflCode', 'Trường Phân loại không hợp lệ'],
    ];
    for (const bad of BAD) {
      for (const [field, message] of cases) {
        expect(
          validateRehabChargeItemSubmit({ entity: { ...base, [field]: bad } }),
        ).toBe(message);
      }
    }
    const payload: Record<string, unknown> = {
      entity: { ...base, px: '', zt: '' },
    };
    expect(validateRehabChargeItemSubmit(payload)).toBeNull();
    expect(payload.entity).not.toHaveProperty('px');
    expect(payload.entity).not.toHaveProperty('zt');
    expect(
      validateRehabChargeItemSubmit({
        keyValue: 'abc',
        entity: { PY: 'HM PM' },
      }),
    ).toBe('Trường Mã đầu chữ không hợp lệ');
  });
});
