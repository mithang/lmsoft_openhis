import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { outpRegPageState } from '@/lib/outp-reg-page';

/**
 * dot-2191 partial-fix144 (verify184) — OutpRegSearch web-cis
 * fail-closed theo spec BFF thật: GET /api/cis/dang-ky-kham trả
 * `{ok:true, data, total:data.length, count:data.length}` (không
 * phân trang), dòng object qua OutpRegSchema + stripCisSensitive;
 * upstream .NET OutpatientServiceController.OutpRegRecordsAsync
 * [Route("OutpRegQuery")]. Trước: objectRows lọc lặng dòng rác,
 * bỏ qua total/count -> rỗng giả.
 */
const ROWS = [
  { mzh: 'M1', xm: 'BN A', ghzt: '0' },
  { mzh: 'M2', xm: 'BN B', ghzt: '1' },
];
const okPayload = (rows: unknown[] = ROWS) => ({
  ok: true,
  data: rows,
  total: rows.length,
  count: rows.length,
});
const mutate = (patch: Record<string, unknown>) => ({ ...okPayload(), ...patch });

describe('dot-2191 OutpRegSearch outpRegPageState (partial-fix144)', () => {
  it('payload đúng spec giữ nguyên dòng/total/count', () => {
    expect(outpRegPageState(okPayload())).toEqual({
      data: ROWS,
      total: 2,
      count: 2,
    });
    expect(outpRegPageState(okPayload([ROWS[0]]))?.total).toBe(1);
  });

  it('rỗng thật []/0/0 hợp lệ, không thành lỗi', () => {
    expect(outpRegPageState(okPayload([]))).toEqual({
      data: [],
      total: 0,
      count: 0,
    });
  });

  it('dòng rác không còn lọc lặng -> null (kể cả mọi dòng rác)', () => {
    for (const bad of [null, 5, 'x', [{ mzh: 'a' }], undefined, true]) {
      expect(outpRegPageState(okPayload([ROWS[0], bad]))).toBeNull();
      expect(outpRegPageState(okPayload([bad]))).toBeNull();
    }
  });

  it('total/count lệch data.length -> null, không lùi/nâng', () => {
    expect(outpRegPageState(mutate({ total: 3 }))).toBeNull();
    expect(outpRegPageState(mutate({ total: 1 }))).toBeNull();
    expect(outpRegPageState(mutate({ count: 0 }))).toBeNull();
    expect(outpRegPageState(mutate({ total: 0, count: 0 }))).toBeNull();
    // total>0 mà data=[] là rỗng giả, không phải rỗng thật.
    expect(
      outpRegPageState({ ok: true, data: [], total: 2, count: 2 }),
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
      expect(outpRegPageState(mutate({ total: bad }))).toBeNull();
      expect(outpRegPageState(mutate({ count: bad }))).toBeNull();
    }
  });

  it('envelope sai -> null', () => {
    expect(outpRegPageState(mutate({ data: {} }))).toBeNull();
    expect(outpRegPageState({ ...okPayload(), ok: false })).toBeNull();
    expect(outpRegPageState({ ...okPayload(), ok: 'true' })).toBeNull();
    expect(outpRegPageState(null)).toBeNull();
    expect(outpRegPageState('ok')).toBeNull();
    expect(outpRegPageState([])).toBeNull();
    const { total: _t, ...noTotal } = okPayload();
    expect(outpRegPageState(noTotal)).toBeNull();
  });

  it('component dùng helper, không còn objectRows; lỗi tường minh sẵn có', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/components/OutpRegSearch.tsx'),
      'utf8',
    );
    expect(src).toContain('outpRegPageState<OutpReg>(json)');
    expect(src).not.toContain('objectRows<OutpReg>');
    expect(src).toContain('Không tra cứu được đăng ký khám.');
    expect(src).toContain('setRows(page.data)');
  });
});
