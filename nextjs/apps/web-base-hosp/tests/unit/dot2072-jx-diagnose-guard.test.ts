import { describe, expect, it } from 'vitest';
import type { MedicineRow } from '@/components/MedicineSearch';
import {
  filterMedicinesByJx,
  jxCodeOf,
  jxCounts,
  matchesMedicineKeyword,
} from '@/lib/medicine-jx-filter';
import { filterDiagnoseByKeyword, type HisDiagnose } from '@/lib/manage-api';

/**
 * dot-2072 (verify68 partial-fix33): residual verify67 — `jxCodeOf`
 * String(raw) + `filterDiagnoseByKeyword` String(v) biến rác
 * (mảng/bool/Infinity/object) thành mã/khớp giả. BFF zod chặn trước,
 * defense-in-depth ở helper thuần. Chỉ chuỗi thật + số hữu hạn;
 * chuỗi thật 'Infinity' giữ nguyên văn như dot-2069/2070.
 */
const garbageRow = (jx: unknown): MedicineRow => ({ jx }) as MedicineRow;
const garbageDiag = (v: unknown): HisDiagnose =>
  ({ ZDDM: v, ZDMC: v, ZDDM_ICD10: v }) as HisDiagnose;

describe('dot2072 jxCodeOf guard (web-base-hosp)', () => {
  it('mã thật giữ nguyên: chuỗi trim, số hữu hạn, chuỗi Infinity nguyên văn', () => {
    expect(jxCodeOf(garbageRow(' 3 '))).toBe('3');
    expect(jxCodeOf(garbageRow(3))).toBe('3');
    expect(jxCodeOf(garbageRow('Infinity'))).toBe('Infinity');
    expect(jxCodeOf(garbageRow(null))).toBeNull();
  });

  it('jx rác không thành mã giả, không vào đếm/lọc', () => {
    expect(jxCodeOf(garbageRow(['3']))).toBeNull();
    expect(jxCodeOf(garbageRow(true))).toBeNull();
    expect(jxCodeOf(garbageRow(Infinity))).toBeNull();
    expect(jxCodeOf(garbageRow(NaN))).toBeNull();
    expect(jxCodeOf(garbageRow({ toString: () => '3' }))).toBeNull();
    const rows = [garbageRow('3'), garbageRow(['3']), garbageRow(true), garbageRow(Infinity)];
    expect(jxCounts(rows)).toEqual([{ jx: '3', count: 1 }]);
    expect(filterMedicinesByJx(rows, '3')).toHaveLength(1);
    expect(filterMedicinesByJx(rows, 'true')).toEqual([]);
  });

  it('matchesMedicineKeyword: ypCode/ypmc rác không crash .trim/.toLowerCase', () => {
    const row = { ypCode: ['00001904-1'], ypmc: 123 } as unknown as MedicineRow;
    expect(matchesMedicineKeyword(row, '00001904-1')).toBe(false);
    expect(matchesMedicineKeyword(row, '123')).toBe(false);
    expect(
      matchesMedicineKeyword({ ypCode: ' 00001904-1 ', ypmc: 'Aspirin' } as MedicineRow, 'aspirin'),
    ).toBe(true);
  });
});

describe('dot2072 filterDiagnoseByKeyword guard (web-base-hosp)', () => {
  const real: HisDiagnose = { ZDDM: 'ZYXJ10', ZDMC: '瘀阻胃络证', ZDDM_ICD10: 'ZYXJ10' };

  it('dòng thật + số hữu hạn + chuỗi Infinity nguyên văn vẫn khớp', () => {
    expect(filterDiagnoseByKeyword([real], 'zyxj')).toEqual([real]);
    expect(filterDiagnoseByKeyword([garbageDiag(123)], '12')).toHaveLength(1);
    expect(filterDiagnoseByKeyword([garbageDiag('Infinity')], 'infinity')).toHaveLength(1);
    expect(filterDiagnoseByKeyword([real], '')).toEqual([real]);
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
