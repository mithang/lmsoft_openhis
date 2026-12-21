import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { diagnosePageState } from '@/lib/diagnose-page';
import { paginateDiagnose, type HisDiagnose } from '@/lib/manage-api';

/**
 * dot-2184 partial-fix137 (verify177) — DiagnoseLookup web-base-hosp
 * fail-closed theo spec BFF thật của chính portal này:
 * route.ts `{ok:true, ...paginateDiagnose(...)}`, pageSize 1..100;
 * paginateDiagnose total=rows.length, data=slice(start,start+pageSize),
 * count=data.length; dòng HisDiagnoseSchema/optStr object,
 * ZDDM/ZDMC/ZDDM_ICD10 string|null|undefined.
 * Trước (dot-2107): lọc lặng dòng rác + lùi total/count + Math.max
 * nâng total + kẹp count.
 */
const row = (code: string): HisDiagnose => ({ ZDDM: code, ZDMC: `Tên ${code}`, ZDDM_ICD10: code });
const ROWS = Array.from({ length: 20 }, (_, i) => row(`A${String(i).padStart(2, '0')}`));
const ok = (page: number, pageSize: number, rows: HisDiagnose[] = ROWS) => ({
  ok: true,
  ...paginateDiagnose(rows, page, pageSize),
});

describe('diagnosePageState — payload đúng spec giữ nguyên', () => {
  it('trang đầy / trang cuối lẻ / khớp đúng output paginateDiagnose', () => {
    expect(diagnosePageState(ok(1, 15), 1, 15)).toMatchObject({ total: 20, count: 15 });
    expect(diagnosePageState(ok(2, 15), 2, 15)?.data).toHaveLength(5);
    expect(diagnosePageState(ok(2, 15), 2, 15)?.data[0].ZDDM).toBe('A15');
  });
  it('rỗng thật []/0/0 hợp lệ', () => {
    expect(diagnosePageState(ok(1, 15, []), 1, 15)).toEqual({ data: [], total: 0, count: 0 });
  });
  it('trang vượt cuối data=[]/count=0/total>0 hợp lệ', () => {
    expect(diagnosePageState(ok(99, 15), 99, 15)).toEqual({ data: [], total: 20, count: 0 });
    expect(diagnosePageState(ok(3, 10), 3, 10)).toEqual({ data: [], total: 20, count: 0 });
  });
  it('field null/thiếu + field lạ passthrough giữ nguyên', () => {
    const payload = { ok: true, data: [{ ZDDM: null, extra: 1 }], total: 1, count: 1 };
    expect(diagnosePageState(payload, 1, 15)?.data).toEqual([{ ZDDM: null, extra: 1 }]);
  });
});

describe('diagnosePageState — lệch spec fail-closed (null), không lọc/lùi', () => {
  it('dòng không phải object không bị lọc lặng', () => {
    for (const bad of [null, 'A00', 1, ['A00'], true]) {
      const payload = { ok: true, data: [row('A00'), bad], total: 2, count: 2 };
      expect(diagnosePageState(payload, 1, 15)).toBeNull();
    }
  });
  it('field mã/tên sai kiểu (số/bool/object/mảng) -> null', () => {
    for (const bad of [123, true, {}, ['A00']]) {
      expect(
        diagnosePageState({ ok: true, data: [{ ZDDM: bad }], total: 1, count: 1 }, 1, 15),
      ).toBeNull();
      expect(
        diagnosePageState({ ok: true, data: [{ ZDMC: bad }], total: 1, count: 1 }, 1, 15),
      ).toBeNull();
    }
  });
  it('total/count hỏng không lùi về số dòng', () => {
    const base = ok(1, 15);
    for (const bad of [undefined, null, '20', -1, 20.5, NaN, Infinity, 1e21]) {
      expect(diagnosePageState({ ...base, total: bad }, 1, 15)).toBeNull();
      expect(diagnosePageState({ ...base, count: bad }, 1, 15)).toBeNull();
    }
  });
  it('count != data.length -> null (không kẹp count)', () => {
    expect(diagnosePageState({ ...ok(1, 15), count: 14 }, 1, 15)).toBeNull();
    expect(diagnosePageState({ ...ok(1, 15), count: 99 }, 1, 15)).toBeNull();
    expect(diagnosePageState({ ok: true, data: [], total: 0, count: 1 }, 1, 15)).toBeNull();
  });
  it('data.length không khớp slice(total,page,pageSize) -> null', () => {
    // total nhỏ hơn số dòng trả (trước Math.max nâng total giả).
    expect(
      diagnosePageState({ ok: true, data: ROWS.slice(0, 3), total: 2, count: 3 }, 1, 15),
    ).toBeNull();
    // Trang chưa cuối mà thiếu dòng (total phồng).
    expect(
      diagnosePageState({ ok: true, data: ROWS.slice(0, 3), total: 20, count: 3 }, 1, 15),
    ).toBeNull();
    // Vượt pageSize.
    expect(
      diagnosePageState({ ok: true, data: ROWS.slice(0, 16), total: 20, count: 16 }, 1, 15),
    ).toBeNull();
    // Rỗng giả khi total còn dòng ở trang này.
    expect(diagnosePageState({ ok: true, data: [], total: 5, count: 0 }, 1, 15)).toBeNull();
    // Đúng payload trang 1 nhưng khai trang 2.
    expect(diagnosePageState(ok(1, 15), 2, 15)).toBeNull();
  });
  it('envelope/page/pageSize sai -> null', () => {
    expect(diagnosePageState({ ...ok(1, 15), ok: false }, 1, 15)).toBeNull();
    expect(diagnosePageState({ ok: true, data: {}, total: 0, count: 0 }, 1, 15)).toBeNull();
    for (const bad of [null, undefined, 'x', 1, []]) {
      expect(diagnosePageState(bad, 1, 15)).toBeNull();
    }
    // QuerySchema route: page >=1 nguyên, pageSize 1..100 nguyên.
    expect(diagnosePageState(ok(1, 15), 0, 15)).toBeNull();
    expect(diagnosePageState(ok(1, 15), 1.5, 15)).toBeNull();
    expect(diagnosePageState(ok(1, 15), 1, 0)).toBeNull();
    expect(diagnosePageState(ok(1, 15), 1, 101)).toBeNull();
  });
});

describe('DiagnoseLookup wire fail-closed', () => {
  const src = readFileSync(join(process.cwd(), 'src/components/DiagnoseLookup.tsx'), 'utf8');
  it('dùng diagnosePageState(json,p,pageSize), hết lọc lặng/lùi total-count', () => {
    expect(src).toContain('diagnosePageState(json, p, pageSize)');
    expect(src).toContain('Dữ liệu chẩn đoán trả về không đúng định dạng');
    expect(src).not.toContain('data.filter');
    expect(src).not.toContain('Math.max(validTotal');
    expect(src).not.toContain('Math.min(validCount');
    expect(src).not.toContain('export function diagnosePageState');
  });
});
