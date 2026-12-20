import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpGetActionParams, herpRowActionHasGarbageParam } from '@/lib/herp-actions';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2061 (verify57): residual verify56 — GET rowAction
// String(v ?? '') biến nestedParams thành '[object Object]',
// numberParam rác thành 'NaN'; param dòng rác qua fmt thành id
// '—'/0 khi ghi. Nay herpGetActionParams bỏ khóa không phẳng
// được, herpRowActionHasGarbageParam chặn trước confirm/prompt.
describe('dot-2061 partial fix22 Herp GET rowAction + guard param rác', () => {
  it('herpGetActionParams: chuỗi nguyên văn/số hữu hạn giữ, rác bỏ khóa', () => {
    expect(herpGetActionParams({
      code: ' A1 ', empty: '', n: 7, zero: 0, neg: -2.5,
      dto: { djId: 1 }, arr: ['1'], bool: true, nil: null,
      undef: undefined, nan: NaN, inf: Infinity, ninf: -Infinity,
    })).toEqual({ code: ' A1 ', empty: '', n: '7', zero: '0', neg: '-2.5' });
    expect(herpGetActionParams({})).toEqual({});
  });
  it('guard: param dòng bool/object/mảng/Infinity/NaN-text bị chặn', () => {
    const spec = { params: { thId: 'thId', operationType: '=1' } };
    for (const bad of [true, false, {}, [], ['9'], Infinity, NaN, 'Infinity', ' +NaN ']) {
      expect(herpRowActionHasGarbageParam(spec, { thId: bad }, {})).toBe(true);
    }
    expect(herpRowActionHasGarbageParam(spec, { thId: ' 9 ' }, {})).toBe(false);
    expect(herpRowActionHasGarbageParam(spec, { thId: 9 }, {})).toBe(false);
    // Chuỗi trống thường (vd FPH chưa có) + literal giữ contract cũ.
    expect(herpRowActionHasGarbageParam(spec, { thId: '' }, {})).toBe(false);
    expect(herpRowActionHasGarbageParam(spec, {}, {})).toBe(false);
    // Toolbar không dòng: không chặn (param literal/sinh số như cũ).
    expect(herpRowActionHasGarbageParam(spec, undefined, {})).toBe(false);
  });
  it('guard: nestedParams + numberParam trống/không phải số bị chặn, số thật qua', () => {
    const spec = {
      nestedParams: {
        key: 'dto',
        params: { djId: 'crkId', djlx: 'djlx', shzt: '=1' },
        numberParams: ['djId', 'djlx'],
      },
    };
    expect(herpRowActionHasGarbageParam(spec, { crkId: 5, djlx: '2' }, {})).toBe(false);
    expect(herpRowActionHasGarbageParam(spec, { crkId: ' 5 ', djlx: 2 }, {})).toBe(false);
    for (const row of [
      { crkId: '', djlx: 2 }, { djlx: 2 }, { crkId: null, djlx: 2 },
      { crkId: 'abc', djlx: 2 }, { crkId: [5], djlx: 2 },
      { crkId: 5, djlx: true }, { crkId: 5, djlx: 'NaN' },
    ]) {
      expect(herpRowActionHasGarbageParam(spec, row, {})).toBe(true);
    }
    const flat = { params: { ids: 'wztjId' }, numberParams: ['ids'] };
    expect(herpRowActionHasGarbageParam(flat, { wztjId: 0 }, {})).toBe(false);
    expect(herpRowActionHasGarbageParam(flat, { wztjId: ' ' }, {})).toBe(true);
  });
  it('guard: numberParam từ ô tìm kiếm không phải số bị chặn, trống để guard nhãn cũ', () => {
    const spec = {
      paramsFromSearch: { pdId: 'pdId' },
      paramsFromSearchOptional: { warehouseId: 'warehouseId' },
      numberParams: ['pdId', 'warehouseId'],
    };
    expect(herpRowActionHasGarbageParam(spec, undefined, { pdId: '12', warehouseId: '3' })).toBe(false);
    expect(herpRowActionHasGarbageParam(spec, undefined, { pdId: 'abc' })).toBe(true);
    expect(herpRowActionHasGarbageParam(spec, undefined, { pdId: '12', warehouseId: 'NaN' })).toBe(true);
    expect(herpRowActionHasGarbageParam(spec, undefined, { pdId: '', warehouseId: '' })).toBe(false);
  });
  it('HerpViews/YyQueryView dùng helper, không String(v ?? \'\') GET/chi tiết', () => {
    const views = read('src/components/HerpViews.tsx');
    expect(views).toContain('herpRowActionHasGarbageParam(a, row, search)');
    expect(views).toContain('await bffGet(a.action, herpGetActionParams(payload))');
    expect(views).not.toContain("String(v ?? '')");
    const yy = read('src/components/YyQueryView.tsx');
    expect(yy).toContain('const value = identityText(row[param]);');
    expect(yy).not.toContain('String(row[param]');
  });
});
