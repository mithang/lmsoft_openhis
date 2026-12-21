import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  PATIENT_VISIT_PAGE_SIZE,
  parsePatientVisitPage,
  patientVisitHasNext,
  patientVisitListState,
  patientVisitSingleRows,
} from '@/lib/patient-visit';

// dot-2038: PatientSearch/EncounterSearch từng cố định page 1/rows 20
// và chỉ hiện "Đã tải dữ liệu." — dòng thật không hiện, lượt 21+
// không xem được. Nay BFF nhận page, UI hiện bảng + chuyển trang.
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');

describe('dot-2038 patient visit pagination', () => {
  it('parse page: vắng/trắng -> 1, nguyên hợp lệ giữ, rác -> null', () => {
    expect(parsePatientVisitPage(null)).toBe(1);
    expect(parsePatientVisitPage('  ')).toBe(1);
    expect(parsePatientVisitPage('3')).toBe(3);
    expect(parsePatientVisitPage('0')).toBeNull();
    expect(parsePatientVisitPage('-1')).toBeNull();
    expect(parsePatientVisitPage('1.5')).toBeNull();
    expect(parsePatientVisitPage('abc')).toBeNull();
    expect(parsePatientVisitPage('10001')).toBeNull();
  });

  it('rows fail-closed dot-2203: {rows,total,page,records} / sentinel mzh', () => {
    expect(patientVisitListState({ rows: [{ xm: 'B' }], total: 1, page: 1, records: 1 }, 1)?.rows)
      .toEqual([{ xm: 'B' }]);
    expect(patientVisitListState([{ xm: 'A' }], 1)).toBeNull();
    expect(patientVisitSingleRows({ xm: 'C', mzh: '1' })).toEqual([{ xm: 'C', mzh: '1' }]);
    expect(patientVisitSingleRows({ ok: true })).toEqual([]);
    expect(patientVisitSingleRows(null)).toBeNull();
  });

  it('hasNext theo records thật (Pagination.records của Invoke)', () => {
    expect(patientVisitHasNext(PATIENT_VISIT_PAGE_SIZE, 1)).toBe(false);
    expect(patientVisitHasNext(PATIENT_VISIT_PAGE_SIZE + 1, 1)).toBe(true);
    expect(patientVisitHasNext(PATIENT_VISIT_PAGE_SIZE + 1, 2)).toBe(false);
  });

  it('route + component không còn cố định page 1 / text placeholder', () => {
    for (const f of [
      'src/app/api/cis/patients/route.ts',
      'src/app/api/cis/encounter/route.ts',
    ]) {
      const src = read(f);
      expect(src, f).toContain('parsePatientVisitPage');
      expect(src, f).not.toContain('rows: 20, page: 1');
    }
    for (const f of ['src/components/PatientSearch.tsx', 'src/components/EncounterSearch.tsx']) {
      const src = read(f);
      expect(src, f).toContain('PatientVisitResults');
      expect(src, f).toContain("qs.set('page'");
      expect(src, f).not.toContain('>Đã tải dữ liệu.</p>');
    }
  });
});
