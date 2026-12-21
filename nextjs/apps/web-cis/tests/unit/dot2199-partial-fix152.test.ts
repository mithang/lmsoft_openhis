import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { treatmentInfoPageState } from '@/lib/treatment-info-page';

/**
 * dot-2199 partial-fix152 (verify192) — cụm treatment-info web-cis
 * (TreatmentInfoSearch + tab lượt khám PatientRecord360Search)
 * fail-closed theo spec BFF thật: GET /api/cis/treatment-info trả
 * `{ok:true, found:false, data:[], total:0, count:0}` hoặc
 * `{ok:true, found:true, data, total:data.length,
 * count:data.length}` (không phân trang), dòng object qua
 * TreatmentInfoSchema + publicTreatmentInfo; upstream .NET CIS.API
 * PatientTreatmentInfoController.PatientTreatmentInfoQuery ->
 * SelectTreatmentEntities: List<TreatmentVo>. Trước: objectRows lọc
 * lặng dòng rác ở cả 2 component, bỏ qua total/count -> thiếu lượt
 * khám im lặng/rỗng giả.
 */
const ROWS = [
  { jzId: 'J1', mzh: 'M1', xm: 'BN A', csny: null, zjlx: null },
  { jzId: 'J2', mzh: 'M1', xm: 'BN A', csny: '1990-01-01', zjlx: '1' },
];
const okPayload = (rows: unknown[] = ROWS) => ({
  ok: true,
  found: rows.length > 0,
  data: rows,
  total: rows.length,
  count: rows.length,
});
const mutate = (patch: Record<string, unknown>) => ({ ...okPayload(), ...patch });
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-2199 treatment-info treatmentInfoPageState (partial-fix152)', () => {
  it('payload đúng spec giữ nguyên dòng/total/count/found, field nullable qua', () => {
    expect(treatmentInfoPageState(okPayload())).toEqual({
      data: ROWS,
      total: 2,
      count: 2,
      found: true,
    });
    expect(treatmentInfoPageState(okPayload([ROWS[0]]))?.total).toBe(1);
  });

  it('rỗng thật []/0/0/found:false hợp lệ, không thành lỗi', () => {
    expect(treatmentInfoPageState(okPayload([]))).toEqual({
      data: [],
      total: 0,
      count: 0,
      found: false,
    });
  });

  it('dòng rác không còn lọc lặng -> null (kể cả mọi dòng rác)', () => {
    for (const bad of [null, 5, 'x', [{ mzh: 'a' }], undefined, true]) {
      expect(treatmentInfoPageState(okPayload([ROWS[0], bad]))).toBeNull();
      expect(treatmentInfoPageState(okPayload([bad]))).toBeNull();
      // data=[null] + found:false từng thành rỗng giả.
      expect(
        treatmentInfoPageState({
          ok: true,
          found: false,
          data: [bad],
          total: 1,
          count: 1,
        }),
      ).toBeNull();
    }
  });

  it('found lệch data/sai kiểu -> null (dot-1811/1816 giữ nguyên)', () => {
    expect(treatmentInfoPageState(mutate({ found: false }))).toBeNull();
    expect(
      treatmentInfoPageState({ ok: true, found: true, data: [], total: 0, count: 0 }),
    ).toBeNull();
    for (const bad of ['true', 'false', 1, 0, undefined, null, {}, []]) {
      expect(treatmentInfoPageState(mutate({ found: bad }))).toBeNull();
      expect(
        treatmentInfoPageState({ ok: true, found: bad, data: [], total: 0, count: 0 }),
      ).toBeNull();
    }
  });

  it('total/count lệch data.length -> null, không lùi/nâng', () => {
    expect(treatmentInfoPageState(mutate({ total: 3 }))).toBeNull();
    expect(treatmentInfoPageState(mutate({ total: 1 }))).toBeNull();
    expect(treatmentInfoPageState(mutate({ count: 0 }))).toBeNull();
    expect(treatmentInfoPageState(mutate({ total: 0, count: 0 }))).toBeNull();
    // total>0 mà data=[] là rỗng giả, không phải rỗng thật.
    expect(
      treatmentInfoPageState({ ok: true, found: false, data: [], total: 2, count: 2 }),
    ).toBeNull();
  });

  it('total/count hỏng kiểu -> null', () => {
    for (const bad of [
      Number.POSITIVE_INFINITY,
      Number.NaN,
      -1,
      1.5,
      '2',
      null,
      undefined,
    ]) {
      expect(treatmentInfoPageState(mutate({ total: bad }))).toBeNull();
      expect(treatmentInfoPageState(mutate({ count: bad }))).toBeNull();
    }
  });

  it('envelope sai -> null', () => {
    expect(treatmentInfoPageState(mutate({ data: {} }))).toBeNull();
    expect(treatmentInfoPageState(mutate({ data: null }))).toBeNull();
    expect(treatmentInfoPageState({ ...okPayload(), ok: false })).toBeNull();
    expect(treatmentInfoPageState({ ...okPayload(), ok: 'true' })).toBeNull();
    expect(treatmentInfoPageState(null)).toBeNull();
    expect(treatmentInfoPageState('ok')).toBeNull();
    expect(treatmentInfoPageState([])).toBeNull();
    const { total: _t, ...noTotal } = okPayload();
    expect(treatmentInfoPageState(noTotal)).toBeNull();
    const { found: _f, ...noFound } = okPayload();
    expect(treatmentInfoPageState(noFound)).toBeNull();
  });

  it('cả 2 component dùng helper, không còn objectRows treatment; lỗi tường minh sẵn có', () => {
    const treatment = src('components/TreatmentInfoSearch.tsx');
    expect(treatment).toContain('treatmentInfoPageState<TreatmentRow>(json)');
    expect(treatment).not.toContain('objectRows<');
    expect(treatment).toContain('setRows(page.data)');
    expect(treatment).toContain('Không tải được thông tin điều trị');
    const p360 = src('components/PatientRecord360Search.tsx');
    expect(p360).toContain('treatmentInfoPageState<TreatmentInfo>(json)');
    expect(p360).not.toContain('objectRows<TreatmentInfo>');
    expect(p360).toContain('Không tải được lượt khám');
    // dot-2201: residual tab y lệnh Patient360 đã đóng — bỏ
    // objectRows/safeCount, fail-closed doctorAdvicePageState
    // (dot2201-partial-fix154).
    expect(p360).not.toContain('objectRows<DoctorAdvice>');
    expect(p360).toContain('doctorAdvicePageState<DoctorAdvice>(json, t)');
  });
});
