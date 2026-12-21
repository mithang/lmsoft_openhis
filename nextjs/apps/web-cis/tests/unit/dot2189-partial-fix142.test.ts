import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { doctorAdvicePageState } from '@/lib/doctor-advice-page';
import { paginateRows } from '@/lib/manage-api';

/**
 * dot-2189 partial-fix142 (verify182) — DoctorAdviceSearch web-cis
 * fail-closed theo spec BFF thật của chính portal này: GET
 * /api/cis/y-lenh-noi-tru?zyh=&yzlx=<tab>&pageSize=100 (không gửi
 * page -> mặc định 1) trả `{ok:true, yzlx, ...paginateRows(
 * filtered, 1, 100)}`; paginateRows total=filtered.length,
 * data=slice(0,100), count=data.length; dòng là object
 * (typedRows DoctorAdviceSchema + stripCisSensitive), upstream
 * .NET GetDoctorAdviceRecoreAsync BusResult<List<
 * MedicalDoctorsAdviceVo>>. Trước: objectRows lọc lặng dòng rác +
 * safeCount(total, rows.length) lùi/nâng total hỏng.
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

describe('dot-2189 DoctorAdviceSearch doctorAdvicePageState (partial-fix142)', () => {
  it('payload đúng spec paginateRows giữ nguyên, cả 4 tab', () => {
    expect(doctorAdvicePageState(okPayload(), 'cq')).toMatchObject({
      total: 4,
      count: 4,
    });
    expect(doctorAdvicePageState(okPayload(), 'cq')?.data).toEqual(ROWS4);
    for (const yzlx of ['cq', 'ls', 'dr', 'zx']) {
      expect(doctorAdvicePageState(okPayload(ROWS4, yzlx), yzlx)?.total).toBe(4);
    }
  });

  it('rỗng thật []/0 và trunc total>100 đúng 100 dòng đầu vẫn hợp lệ', () => {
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
    // Biên 100/101.
    expect(doctorAdvicePageState(okPayload(ROWS150.slice(0, 100)), 'cq')?.data).toHaveLength(100);
    expect(doctorAdvicePageState(okPayload(ROWS150.slice(0, 101)), 'cq')).toMatchObject({
      total: 101,
      count: 100,
    });
  });

  it('dòng rác không còn lọc lặng -> null', () => {
    for (const bad of [null, 5, 'x', [{ Yzmc: 'a' }], undefined, true]) {
      const data = [...ROWS4.slice(0, 3), bad];
      expect(doctorAdvicePageState(mutate({ data }), 'cq')).toBeNull();
    }
    // data không phải mảng / ok sai / json không phải object.
    expect(doctorAdvicePageState(mutate({ data: {} }), 'cq')).toBeNull();
    expect(doctorAdvicePageState({ ...okPayload(), ok: false }, 'cq')).toBeNull();
    expect(doctorAdvicePageState(null, 'cq')).toBeNull();
    expect(doctorAdvicePageState('ok', 'cq')).toBeNull();
    expect(doctorAdvicePageState([], 'cq')).toBeNull();
  });

  it('total/count hỏng -> null, không lùi/nâng/trunc', () => {
    for (const bad of [
      Number.POSITIVE_INFINITY,
      Number.NaN,
      -1,
      4.5,
      '4',
      1e21,
      null,
      undefined,
      true,
    ]) {
      expect(doctorAdvicePageState(mutate({ total: bad }), 'cq')).toBeNull();
      expect(doctorAdvicePageState(mutate({ count: bad }), 'cq')).toBeNull();
    }
    // total nhỏ hơn số dòng (trước safeCount nâng thành 4) -> null.
    expect(doctorAdvicePageState(mutate({ total: 2 }), 'cq')).toBeNull();
    // count lệch data.length hai chiều -> null.
    expect(doctorAdvicePageState(mutate({ count: 3 }), 'cq')).toBeNull();
    expect(doctorAdvicePageState(mutate({ count: 5 }), 'cq')).toBeNull();
  });

  it('data.length lệch slice trang 1/100 -> null (thiếu/thừa, rỗng giả)', () => {
    expect(
      doctorAdvicePageState(mutate({ data: ROWS4.slice(0, 3), count: 3 }), 'cq'),
    ).toBeNull();
    // total>0 mà data=[] từng hiện rỗng giả/không dòng đọc được.
    expect(doctorAdvicePageState(mutate({ data: [], count: 0 }), 'cq')).toBeNull();
    // total=0 mà còn dòng.
    expect(
      doctorAdvicePageState(
        { ok: true, yzlx: 'cq', data: [ROWS4[0]], total: 0, count: 1 },
        'cq',
      ),
    ).toBeNull();
    // total>100 mà thiếu dòng trunc (99) hoặc thừa quá pageSize (101).
    expect(
      doctorAdvicePageState(
        mutate({ data: ROWS150.slice(0, 99), count: 99 }, ROWS150),
        'cq',
      ),
    ).toBeNull();
    expect(
      doctorAdvicePageState(
        mutate({ data: ROWS150.slice(0, 101), count: 101 }, ROWS150),
        'cq',
      ),
    ).toBeNull();
  });

  it('yzlx echo khác tab yêu cầu / tab ngoài spec -> null', () => {
    expect(doctorAdvicePageState(okPayload(ROWS4, 'ls'), 'cq')).toBeNull();
    expect(doctorAdvicePageState(mutate({ yzlx: undefined }), 'cq')).toBeNull();
    expect(doctorAdvicePageState(mutate({ yzlx: 'CQ' }), 'cq')).toBeNull();
    expect(doctorAdvicePageState(okPayload(), 'xx')).toBeNull();
    expect(doctorAdvicePageState(okPayload(), '')).toBeNull();
  });

  it('component dùng doctorAdvicePageState, bỏ objectRows/safeCount', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/components/DoctorAdviceSearch.tsx'),
      'utf8',
    );
    expect(src).toContain('doctorAdvicePageState<DoctorAdvice>(json, t)');
    expect(src).not.toContain('objectRows<');
    expect(src).not.toContain('safeCount(');
  });
});
