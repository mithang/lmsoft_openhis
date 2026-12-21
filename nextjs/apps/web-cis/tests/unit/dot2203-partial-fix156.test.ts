import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  PATIENT_VISIT_PAGE_SIZE,
  patientVisitHasNext,
  patientVisitListState,
  patientVisitSingleRows,
} from '@/lib/patient-visit';

// dot-2203 partial-fix156 (verify196): patient-visit objectRows lọc
// lặng dòng rác + nhận mảng trần/{rows} thiếu total/records/page +
// vô hướng/null thành rỗng giả + sentinel Invoke {ok:true} nhánh mzh
// thành 1 dòng trắng. Spec .NET: GetPatientVisitList qua
// QueryWithPage/PageSlice Take(20), CisController.Invoke bọc
// {rows,total,page,records} (total=ceil(records/20) hoặc 0);
// SelectTreatmentEntitie FirstOrDefault -> TreatEntityObj hoặc null
// -> Invoke data=result ?? {ok:true}.
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');
const row = (i: number) => ({ xm: `BN${i}`, kh: null, sj: null });
const pageOf = (n: number, records: number, page = 1) => ({
  rows: Array.from({ length: n }, (_, i) => row(i)),
  total: records === 0 ? 0 : Math.ceil(records / PATIENT_VISIT_PAGE_SIZE),
  page,
  records,
});

describe('dot-2203 patient-visit fail-closed', () => {
  it('hợp lệ: rỗng thật, trang đầy, trang cuối ngắn, trang vượt cuối', () => {
    expect(patientVisitListState(pageOf(0, 0), 1)).toEqual({ rows: [], records: 0, total: 0 });
    expect(patientVisitListState(pageOf(20, 41), 1)?.rows).toHaveLength(20);
    expect(patientVisitListState(pageOf(1, 41, 3), 3)?.rows).toHaveLength(1);
    // Trang vượt cuối: rows=[] nhưng records/total thật giữ nguyên.
    expect(patientVisitListState(pageOf(0, 41, 4), 4)).toEqual({ rows: [], records: 41, total: 3 });
    expect(patientVisitHasNext(41, 2)).toBe(true);
    expect(patientVisitHasNext(41, 3)).toBe(false);
    expect(patientVisitHasNext(0, 1)).toBe(false);
  });

  it('lệch spec danh sách -> null, không lọc lặng/rỗng giả', () => {
    expect(patientVisitListState(null, 1)).toBeNull();
    expect(patientVisitListState('x', 1)).toBeNull();
    expect(patientVisitListState([{ xm: 'A' }], 1)).toBeNull(); // mảng trần
    expect(patientVisitListState({ rows: [{ xm: 'A' }] }, 1)).toBeNull(); // thiếu total/page/records
    expect(patientVisitListState({ ...pageOf(1, 1), rows: [null] }, 1)).toBeNull();
    expect(patientVisitListState({ ...pageOf(1, 1), rows: ['x'] }, 1)).toBeNull();
    expect(patientVisitListState({ ...pageOf(1, 1), rows: [[]] }, 1)).toBeNull();
    expect(patientVisitListState({ ...pageOf(1, 1), records: '1' }, 1)).toBeNull();
    expect(patientVisitListState({ ...pageOf(1, 1), records: 1.5 }, 1)).toBeNull();
    expect(patientVisitListState({ ...pageOf(1, 1), records: -1 }, 1)).toBeNull();
    expect(patientVisitListState({ ...pageOf(1, 21), total: 1 }, 1)).toBeNull(); // total != ceil
    expect(patientVisitListState(pageOf(20, 20), 2)).toBeNull(); // page echo lệch
    expect(patientVisitListState(pageOf(19, 41), 1)).toBeNull(); // cửa sổ ngắn hơn records
    expect(patientVisitListState(pageOf(20, 19), 1)).toBeNull(); // nhiều dòng hơn records
    expect(patientVisitListState(pageOf(0, 25, 2), 2)).toBeNull(); // mất dòng trang cuối
  });

  it('nhánh mzh: object thật 1 dòng, sentinel {ok:true} rỗng, còn lại null', () => {
    expect(patientVisitSingleRows({ xm: 'C', mzh: '1', kh: null })).toEqual([
      { xm: 'C', mzh: '1', kh: null },
    ]);
    expect(patientVisitSingleRows({ ok: true })).toEqual([]);
    expect(patientVisitSingleRows(null)).toBeNull();
    expect(patientVisitSingleRows([{ xm: 'C' }])).toBeNull();
    expect(patientVisitSingleRows('x')).toBeNull();
    expect(patientVisitSingleRows({ ok: false })).toEqual([{ ok: false }]);
  });

  it('BFF + client dùng parser fail-closed, không còn objectRows', () => {
    const lib = read('src/lib/patient-visit.ts');
    expect(lib).not.toContain('objectRows<');
    expect(read('src/app/api/cis/patients/route.ts')).toContain('patientVisitListState(data, page)');
    const enc = read('src/app/api/cis/encounter/route.ts');
    expect(enc).toContain('patientVisitSingleRows(data)');
    expect(enc).toContain('patientVisitListState(data, page)');
    const comp = read('src/components/PatientVisitResults.tsx');
    expect(comp).toContain('patientVisitListState(data, page)');
    expect(comp).toContain('role="alert"');
    expect(comp).not.toContain('patientVisitRows');
  });
});
