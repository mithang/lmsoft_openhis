import { describe, expect, it } from 'vitest';
import { filterDiagnoseByKeyword, type HisDiagnose } from '@/lib/manage-api';

/**
 * dot-2072 (verify68 partial-fix33): residual verify65/66/67 —
 * `filterDiagnoseByKeyword` String(v) biến field rác
 * (mảng/bool/Infinity/object) thành khớp giả. BFF zod
 * z.string().nullable() chặn trước, defense-in-depth ở helper thuần.
 * Chỉ chuỗi thật + số hữu hạn; chuỗi thật 'Infinity' giữ nguyên văn.
 */
const garbageDiag = (v: unknown): HisDiagnose =>
  ({ ZDDM: v, ZDMC: v, ZDDM_ICD10: v }) as HisDiagnose;

describe('dot2072 filterDiagnoseByKeyword guard (web-base-web)', () => {
  const real: HisDiagnose = { ZDDM: 'ZYXJ10', ZDMC: '瘀阻胃络证', ZDDM_ICD10: 'ZYXJ10' };

  it('dòng thật + số hữu hạn + chuỗi Infinity nguyên văn vẫn khớp', () => {
    expect(filterDiagnoseByKeyword([real], 'zyxj')).toEqual([real]);
    expect(filterDiagnoseByKeyword([garbageDiag(123)], '12')).toHaveLength(1);
    expect(filterDiagnoseByKeyword([garbageDiag('Infinity')], 'infinity')).toHaveLength(1);
    expect(filterDiagnoseByKeyword([real], '  ')).toEqual([real]);
  });

  it('field rác không khớp giả', () => {
    expect(filterDiagnoseByKeyword([garbageDiag(['ZYXJ10'])], 'zyxj')).toEqual([]);
    expect(filterDiagnoseByKeyword([garbageDiag(true)], 'true')).toEqual([]);
    expect(filterDiagnoseByKeyword([garbageDiag(Infinity)], 'infinity')).toEqual([]);
    expect(filterDiagnoseByKeyword([garbageDiag(NaN)], 'nan')).toEqual([]);
    expect(
      filterDiagnoseByKeyword([garbageDiag({ toString: () => 'ZYXJ10' })], 'zyxj'),
    ).toEqual([]);
  });
});
