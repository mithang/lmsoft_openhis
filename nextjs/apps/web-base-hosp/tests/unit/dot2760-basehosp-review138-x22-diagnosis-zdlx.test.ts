import { describe, expect, it } from 'vitest';
import { validateSysDiagnosisSubmit } from '@/lib/sys-diagnosis-submit';
import { validateCatalogSubmitStrict } from '@/lib/catalog-submit-strict';

/**
 * dot-2760 review138 slice4 X-22 (sau dot-2754 diagnosis
 * own-code/py/wb + surgery ssm/pym/ssm_yb): residual còn lại
 * của SysDiagnosis là zdlx — form gốc là select bindSelect
 * ItemsData DiagnosisType (giá trị mã WM/TCM), entity ghi
 * "Loại chẩn đoán Từ điển tương ứng DiagnosisType", UI Next
 * type select dictCode DiagnosisType; nhưng tier1 khai
 * key:false và strict catalog khai 'text' nên mã loại rác
 * (whitespace nội bộ/phẩy/ẩn/bidi/fullwidth/hỏng) qua cả
 * hai lớp, tạo bản ghi không selector DiagnosisType nào
 * khớp nổi. Senior tự approve (Planning→Review): zdlx là
 * mã từ điển như FK selector nên fail-closed isBadKeyText
 * cả hai lớp (tier1 key:true + strict 'fk'); tên chẩn đoán
 * có khoảng trắng, xóa-chủ-đích zdlx rỗng/null và px/zt/mxb
 * rỗng (= vắng mặt) giữ nguyên, không đổi flow/nhãn/nghiệp
 * vụ, không ép enum WM/TCM (từ điển có thể thêm mã).
 */
const BAD = [
  'WM TCM',
  'WM,TCM',
  'WM\u2060TCM',
  'ＷＭ',
  'WM\u202eTCM',
  'WM\u200bTCM',
  '&nbsp;',
  'WM\ufffdTCM',
  'WM\ud800TCM',
  'W'.repeat(257),
];

const BASE = {
  zdmc: 'Chẩn đoán mẫu',
  zdCode: 'CD-01',
  py: 'CDM',
};

describe('dot-2760 X-22 diagnosis zdlx mã từ điển DiagnosisType', () => {
  it('tier1: zdlx mã rác bị chặn mọi alias, mã thật + tên khoảng trắng qua', () => {
    for (const bad of BAD) {
      expect(
        validateSysDiagnosisSubmit({ entity: { ...BASE, zdlx: bad } }),
      ).toBe('Trường Loại chẩn đoán không hợp lệ');
    }
    expect(
      validateSysDiagnosisSubmit({ keyValue: 1, entity: { ZDLX: 'W M' } }),
    ).toBe('Trường Loại chẩn đoán không hợp lệ');
    for (const good of ['WM', 'TCM', '1', ' WM ']) {
      const payload: Record<string, unknown> = {
        entity: { ...BASE, zdlx: good },
      };
      expect(validateSysDiagnosisSubmit(payload)).toBeNull();
      expect((payload.entity as Record<string, unknown>).zdlx).toBe(
        good.trim(),
      );
    }
  });

  it('tier1: zdlx rỗng/null = xóa chủ đích, px/zt/mxb rỗng = vắng mặt', () => {
    const payload: Record<string, unknown> = {
      entity: { ...BASE, zdlx: '', px: '', zt: '', mxb: '' },
    };
    expect(validateSysDiagnosisSubmit(payload)).toBeNull();
    const entity = payload.entity as Record<string, unknown>;
    expect(entity.zdlx).toBe('');
    expect(entity).not.toHaveProperty('px');
    expect(entity).not.toHaveProperty('zt');
    expect(entity).not.toHaveProperty('mxb');
    expect(
      validateSysDiagnosisSubmit({ entity: { ...BASE, zdlx: null } }),
    ).toBeNull();
    expect(
      validateSysDiagnosisSubmit({ keyValue: 1, entity: { zdlx: '' } }),
    ).toBeNull();
  });

  it('strict: zdlx mã rác bị chặn, mã thật/rỗng qua (xóa-chủ-đích do tier1 quyết)', () => {
    for (const bad of BAD) {
      expect(
        validateCatalogSubmitStrict('SysDiagnosis_SubmitForm', {
          entity: { ...BASE, zdlx: bad },
        }),
      ).toBe('Trường Loại chẩn đoán không hợp lệ');
    }
    expect(
      validateCatalogSubmitStrict('SysDiagnosis_SubmitForm', {
        entity: { ...BASE, zdlx: 'WM' },
      }),
    ).toBeNull();
    expect(
      validateCatalogSubmitStrict('SysDiagnosis_SubmitForm', {
        entity: { ...BASE, zdlx: '' },
      }),
    ).toBeNull();
  });
});
