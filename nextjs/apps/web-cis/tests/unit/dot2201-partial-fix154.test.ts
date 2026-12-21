import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { doctorAdvicePageState } from '@/lib/doctor-advice-page';
import { paginateRows } from '@/lib/manage-api';

/**
 * dot-2201 partial-fix154 (verify194) — tab y lệnh
 * PatientRecord360Search web-cis fail-closed theo spec BFF thật:
 * GET /api/cis/y-lenh-noi-tru?zyh=&yzlx=<tab>&pageSize=100 (không
 * gửi page -> mặc định 1, không yzzt) trả `{ok:true, yzlx,
 * ...paginateRows(filtered, 1, 100)}`; paginateRows
 * total=filtered.length, data=slice(0,100) qua stripCisSensitive,
 * count=data.length; dòng object qua typedRows(DoctorAdviceSchema)
 * trong getDoctorAdvice; upstream .NET WebAPI.Manage
 * MedicalDoctorsAdviceController.GetDoctorAdviceRecoreAsync trả
 * BusResult<List<MedicalDoctorsAdviceVo>>. Cùng request shape với
 * DoctorAdviceSearch dot-2189 nên dùng chung doctorAdvicePageState.
 * Trước: objectRows<DoctorAdvice> lọc lặng dòng rác + safeCount
 * lùi/nâng total hỏng — total>0 mà data=[] báo rỗng, total nhỏ hơn
 * số dòng bị nâng im lặng, yzlx echo khác tab vẫn hiện dưới nhãn
 * tab đang xem.
 */
const row = (i: number) => ({ Yzmc: `Y lệnh ${i + 1}`, Yzzt: 4 });
const ROWS4 = Array.from({ length: 4 }, (_, i) => row(i));
const ROWS150 = Array.from({ length: 150 }, (_, i) => row(i));
const okPayload = (rows = ROWS4, yzlx = 'cq') => ({
  ok: true,
  yzlx,
  ...paginateRows(rows, 1, 100),
});
const mutate = (patch: Record<string, unknown>, rows = ROWS4) => ({
  ...okPayload(rows),
  ...patch,
});
const src = (p: string) =>
  readFileSync(join(process.cwd(), 'src', p), 'utf8');

describe('dot-2201 tab y lệnh Patient360 doctorAdvicePageState (partial-fix154)', () => {
  it('payload đúng spec giữ nguyên cả 4 tab; rỗng thật và trunc 100/total hợp lệ', () => {
    for (const yzlx of ['cq', 'ls', 'dr', 'zx']) {
      expect(doctorAdvicePageState(okPayload(ROWS4, yzlx), yzlx)).toMatchObject({
        total: 4,
        count: 4,
      });
    }
    expect(doctorAdvicePageState(okPayload([]), 'cq')).toEqual({
      data: [],
      total: 0,
      count: 0,
    });
    // dot-1662: chỉ tải 100 dòng đầu, hiện "100 / 150" — không lỗi.
    const trunc = doctorAdvicePageState(okPayload(ROWS150), 'cq');
    expect(trunc?.total).toBe(150);
    expect(trunc?.count).toBe(100);
    expect(trunc?.data).toHaveLength(100);
  });

  it('dòng rác không còn lọc lặng -> null (trước: mất dòng/rỗng giả)', () => {
    for (const bad of [null, 5, 'x', [{ Yzmc: 'a' }], undefined, true]) {
      const data = [...ROWS4.slice(0, 3), bad];
      expect(doctorAdvicePageState(mutate({ data, count: 4 }), 'cq')).toBeNull();
    }
    // Toàn dòng rác + total>0 từng báo "rỗng" kèm total giả.
    expect(
      doctorAdvicePageState(mutate({ data: [null, null], total: 2, count: 2 }), 'cq'),
    ).toBeNull();
  });

  it('total/count lệch slice -> null, không safeCount lùi/nâng', () => {
    // total>0 mà data=[] từng là empty + adviceTotal=total.
    expect(
      doctorAdvicePageState(mutate({ data: [], total: 3, count: 0 }), 'cq'),
    ).toBeNull();
    // total nhỏ hơn số dòng từng bị safeCount nâng thành rows.length.
    expect(doctorAdvicePageState(mutate({ total: 2 }), 'cq')).toBeNull();
    // total lớn hơn slice trang 1 (chưa tới trần 100) là lệch spec.
    expect(doctorAdvicePageState(mutate({ total: 9 }), 'cq')).toBeNull();
    for (const bad of [-1, 1.5, '4', null, undefined, Number.NaN]) {
      expect(doctorAdvicePageState(mutate({ total: bad }), 'cq')).toBeNull();
      expect(doctorAdvicePageState(mutate({ count: bad }), 'cq')).toBeNull();
    }
    expect(doctorAdvicePageState(mutate({ count: 3 }), 'cq')).toBeNull();
  });

  it('yzlx echo khác tab / envelope sai -> null', () => {
    expect(doctorAdvicePageState(okPayload(ROWS4, 'ls'), 'cq')).toBeNull();
    expect(doctorAdvicePageState(mutate({ yzlx: undefined }), 'cq')).toBeNull();
    expect(doctorAdvicePageState({ ...okPayload(), ok: false }, 'cq')).toBeNull();
    expect(doctorAdvicePageState({ ...okPayload(), ok: 'true' }, 'cq')).toBeNull();
    expect(doctorAdvicePageState(null, 'cq')).toBeNull();
    expect(doctorAdvicePageState([], 'cq')).toBeNull();
    expect(doctorAdvicePageState(mutate({ data: {} }), 'cq')).toBeNull();
  });

  it('component dùng helper, hết objectRows/safeCount, lỗi tường minh + reset total', () => {
    const p360 = src('components/PatientRecord360Search.tsx');
    expect(p360).toContain('doctorAdvicePageState<DoctorAdvice>(json, t)');
    expect(p360).not.toContain('objectRows<');
    expect(p360).not.toContain('safeCount(');
    expect(p360).toContain('Không tải được y lệnh (HTTP ${res.status})');
    expect(p360).toContain('setAdviceTotal(page.total)');
    // Request shape giữ nguyên spec đã đối chiếu.
    expect(p360).toContain("new URLSearchParams({ zyh: z, yzlx: t, pageSize: '100' })");
  });
});
