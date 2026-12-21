import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { staffPageState } from '@/app/nhan-vien/StaffClient';

/**
 * dot-2172 partial-fix125 (residual verify165): staffPageState
 * web-emr van theo mau loc-dong/fallback-count dot-2104, chua
 * theo fail-closed usersPageState dot-2170 / staffPageState
 * or+base-hosp dot-2171. Spec BFF GET /api/nhan-vien
 * (lib/staff.ts staffOk/fetchStaffList): ok:true luon data la
 * mang dong object qua normalizeStaff (getHisDoctor
 * typedRows(HisDoctorSchema)), KHONG phan trang nen
 * total === rows.length (khac users total >= rows),
 * distinctPeople = countDistinctPeople(rows) nen
 * 0 <= distinct <= rows.length, upstreamTotal = all.length truoc
 * loc keyword nen upstream >= rows.length. .NET LISController.
 * HisDoctorQuery -> LisHisDoctorDmnService (FindAll) tra
 * BusResult<List<HisDoctorEntity>> (null -> FAIL), khong
 * total/phan trang upstream. []+0/0/0 rong that,
 * []+0/0/upstream>0 loc keyword khong khop hop le. Lech spec ->
 * null de caller hien loi tuong minh, khong loc/fallback/Math.max
 * thanh rong/thieu/tong gia.
 */
describe('dot-2172 web-emr staffPageState fail-closed (partial-fix125)', () => {
  it('payload dung spec giu nguyen, rong that + loc khong khop khong loi', () => {
    expect(staffPageState([{ code: 'A' }, { code: 'B' }], 2, 2, 14))
      .toEqual({ rows: [{ code: 'A' }, { code: 'B' }], total: 2, distinctPeople: 2, upstreamTotal: 14 });
    // Cung mot nguoi nhieu chuc vu: distinct < rows hop le.
    expect(staffPageState([{ code: 'A' }, { code: 'A' }], 2, 1, 2)?.distinctPeople).toBe(1);
    // Dong khong ma: distinct 0 voi rows > 0 hop le (countDistinctPeople bo ma rong).
    expect(staffPageState([{ code: null }], 1, 0, 1)?.distinctPeople).toBe(0);
    expect(staffPageState([], 0, 0, 0))
      .toEqual({ rows: [], total: 0, distinctPeople: 0, upstreamTotal: 0 });
    expect(staffPageState([], 0, 0, 14))
      .toEqual({ rows: [], total: 0, distinctPeople: 0, upstreamTotal: 14 });
  });

  it('data la -> null, khong rong gia', () => {
    for (const bad of [null, undefined, 'x', 1, true, {}]) {
      expect(staffPageState(bad, 0, 0, 0)).toBeNull();
    }
  });

  it('dong rac -> null, khong loc thanh thieu/rong gia', () => {
    for (const badRow of [null, 'x', 1, true, [{ code: 'B' }]]) {
      expect(staffPageState([{ code: 'A' }, badRow], 2, 1, 14)).toBeNull();
      expect(staffPageState([badRow], 1, 0, 14)).toBeNull();
    }
  });

  it('total hong hoac khac rows.length -> null, khong fallback/tong gia', () => {
    const rows = [{ code: 'A' }, { code: 'B' }];
    for (const bad of [
      undefined, null, '2', -1, 1.5, Number.NaN,
      Number.POSITIVE_INFINITY, 1e21, 0, 1, 3, 14,
    ]) {
      expect(staffPageState(rows, bad, 2, 14)).toBeNull();
    }
  });

  it('distinctPeople hong hoac vuot rows -> null, khong liu 0', () => {
    const rows = [{ code: 'A' }, { code: 'B' }];
    for (const bad of [
      undefined, null, '2', -1, 1.5, Number.NaN,
      Number.POSITIVE_INFINITY, 1e21, 3, 99,
    ]) {
      expect(staffPageState(rows, 2, bad, 14)).toBeNull();
    }
    expect(staffPageState([], 0, 1, 14)).toBeNull();
  });

  it('upstreamTotal hong hoac nho hon rows -> null, khong Math.max', () => {
    const rows = [{ code: 'A' }, { code: 'B' }];
    for (const bad of [
      undefined, null, '14', -1, 1.5, Number.NaN,
      Number.POSITIVE_INFINITY, 1e21, 0, 1,
    ]) {
      expect(staffPageState(rows, 2, 2, bad)).toBeNull();
    }
  });

  it('source-lock: caller qua validator, khong loc/fallback', () => {
    const src = readFileSync(join(process.cwd(), 'src/app/nhan-vien/StaffClient.tsx'), 'utf8');
    expect(src).toContain('if (totalCount === null || totalCount !== rows.length) return null;');
    expect(src).toContain('if (distinct === null || distinct > rows.length) return null;');
    expect(src).toContain('if (upstream === null || upstream < rows.length) return null;');
    expect(src).toContain(
      'staffPageState(body.data, body.total, body.distinctPeople, body.upstreamTotal)');
    expect(src).toContain(
      "if (!pageState) throw new Error('Dữ liệu nhân viên trả về không đúng định dạng');");
    expect(src).not.toContain('Math.max(upstream, rows.length)');
    expect(src).not.toContain('data.filter(');
  });
});
