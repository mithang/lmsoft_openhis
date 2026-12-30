import { describe, expect, it } from 'vitest';
import { COMBINATION_TABS } from '@/app/to-chuc/to-hop/combination-config';
import { validateCatalogSubmitStrict } from '@/lib/catalog-submit-strict';
import { validateSysSurgerySubmit } from '@/lib/sys-diagnosis-submit';

/**
 * Slice S2 vòng sửa nhãn web-base-hosp: nhãn hiển thị/thông báo
 * lỗi "Pinyin"/"Mã Pinyin"/"Pinyin thuốc" đổi thành "Mã đầu chữ"
 * (thuốc: "Mã đầu chữ của thuốc") cho dễ hiểu với người dùng Việt.
 * Chỉ đổi nhãn: field name py/pym, key và API giữ nguyên.
 */
describe('label S2 Pinyin -> Mã đầu chữ', () => {
  it('combination-config: cột py/pym nhãn Mã đầu chữ, field name giữ nguyên', () => {
    const cols = COMBINATION_TABS.flatMap((tab) => [
      ...tab.systemColumns,
      ...(tab.ybColumns ?? []),
    ]).filter((c) => c.name === 'py' || c.name === 'pym');
    expect(cols.map((c) => `${c.name}:${c.label}`)).toEqual([
      'py:Mã đầu chữ của thuốc',
      'py:Mã đầu chữ',
      'pym:Mã đầu chữ',
      'py:Mã đầu chữ',
      'pym:Mã đầu chữ',
    ]);
    const allLabels = COMBINATION_TABS.flatMap((tab) => [
      ...tab.systemColumns,
      ...(tab.ybColumns ?? []),
    ]).map((c) => c.label);
    expect(allLabels.some((l) => /pinyin/i.test(l))).toBe(false);
  });

  it('sys-diagnosis-submit: lỗi pym nêu Mã đầu chữ, field pym giữ nguyên', () => {
    expect(
      validateSysSurgerySubmit({ keyValue: 1, entity: { PYM: 'P TM' } }),
    ).toBe('Trường Mã đầu chữ không hợp lệ');
  });

  it('catalog-submit-strict: lỗi pym phẫu thuật + py phân loại phí nêu Mã đầu chữ', () => {
    expect(
      validateCatalogSubmitStrict('SysDiagnosis_SurSubmitForm', {
        entity: { pym: 'P TM' },
      }),
    ).toBe('Trường Mã đầu chữ không hợp lệ');
    expect(
      validateCatalogSubmitStrict('SysChargeClassification_SubmitForm', {
        entity: { py: 'PL PM' },
      }),
    ).toBe('Trường Mã đầu chữ không hợp lệ');
  });
});
