import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { adviceListState } from '@/lib/doctor-advice';

// dot-2202 (partial-fix155, verify195): DoctorAdviceView payload lạ bị
// nuốt thành rỗng/tổng giả (`res?.data ?? []`, `count ?? rows.length`).
// Spec BFF GET /api/xem-y-lenh: ok:true luôn {data: mảng object,
// count: data.length}; lỗi {ok:false, error}. Nguồn .NET
// GetDoctorAdviceRecore: BusResult<List<MedicalDoctorsAdviceVo>>
// SUCCESS + Data=list; BFF typedRows(DoctorAdviceSchema).
describe('dot-2202 emr doctor-advice fail-closed (partial-fix155)', () => {
  const ERR = 'Không tải được danh sách y lệnh';

  it('[] thật + count 0 giữ nguyên rỗng, không lỗi', () => {
    expect(adviceListState({ ok: true, data: [], count: 0 })).toEqual({
      rows: [], count: 0, error: null,
    });
  });

  it('payload đúng spec giữ nguyên rows/count, field nullable null hợp lệ', () => {
    const row = { Yzmc: 'Thuốc A', Zh: null, Tzr: null, DeptName: null, Sl: 2 };
    const st = adviceListState({ ok: true, data: [row, { Yzmc: 'Thuốc B' }], count: 2 });
    expect(st.rows).toEqual([row, { Yzmc: 'Thuốc B' }]);
    expect(st.count).toBe(2);
    expect(st.error).toBeNull();
  });

  it('ok:false giữ error thật; thiếu error → lỗi mặc định', () => {
    expect(adviceListState({ ok: false, error: ' Phiên hết hạn ' }).error).toBe('Phiên hết hạn');
    expect(adviceListState({ ok: false }).error).toBe(ERR);
    expect(adviceListState({ ok: false, error: 5 }).error).toBe(ERR);
  });

  it('envelope không phải object / ok không phải true → lỗi', () => {
    for (const bad of [null, undefined, [], 'x', 5, { data: [], count: 0 }, { ok: 'true', data: [], count: 0 }]) {
      expect(adviceListState(bad).error).toBe(ERR);
    }
  });

  it('ok:true kèm error thật/không phải chuỗi → lỗi, không hiện như thành công', () => {
    expect(adviceListState({ ok: true, data: [], count: 0, error: 'Hỏng upstream' }).error)
      .toBe('Hỏng upstream');
    expect(adviceListState({ ok: true, data: [], count: 0, error: 5 }).error).toBe(ERR);
  });

  it('ok:true mà data thiếu/không phải mảng → lỗi, không rỗng giả', () => {
    for (const bad of [undefined, null, {}, 'x', 5, { rows: [] }]) {
      const st = adviceListState({ ok: true, data: bad, count: 0 });
      expect(st.error).toBe(ERR);
      expect(st.rows).toEqual([]);
    }
    expect(adviceListState({ ok: true, count: 0 }).error).toBe(ERR);
  });

  it('dòng không phải object → lỗi, không lọc lặng lẽ/crash render', () => {
    for (const data of [[null], [5], ['x'], [[{ Yzmc: 'A' }]], [{ Yzmc: 'A' }, null]]) {
      const st = adviceListState({ ok: true, data, count: data.length });
      expect(st.error).toBe(ERR);
      expect(st.rows).toEqual([]);
      expect(st.count).toBe(0);
    }
  });

  it('count thiếu/hỏng/lệch data.length → lỗi, không lùi thành rows.length', () => {
    expect(adviceListState({ ok: true, data: [] }).error).toBe(ERR);
    expect(adviceListState({ ok: true, data: [{ Yzmc: 'A' }] }).error).toBe(ERR);
    for (const bad of [0, 2, -1, 1.5, '1', null, Number.NaN, Number.POSITIVE_INFINITY, 1e21]) {
      expect(adviceListState({ ok: true, data: [{ Yzmc: 'A' }], count: bad }).error).toBe(ERR);
    }
  });

  it('DoctorAdviceView dùng adviceListState, bỏ mẫu nuốt payload cũ', () => {
    const src = readFileSync('src/components/DoctorAdviceView.tsx', 'utf8');
    expect(src).toContain('adviceListState(json)');
    expect(src).not.toContain('res?.data ?? []');
    expect(src).not.toContain('count ?? rows.length');
  });
});
