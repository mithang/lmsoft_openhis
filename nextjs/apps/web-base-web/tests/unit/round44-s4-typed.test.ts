import { describe, expect, it } from 'vitest';
import { stripEnvelopeKeys } from '@/lib/envelope-strip';
import { intParamOf, optionalIntParamOf } from '@/lib/int-param';
import {
  isDecimalPrecisionLost,
  isDecimalText,
} from '@/lib/decimal-precision';
import { pageClientRows } from '@/lib/client-paging';

/**
 * Vòng 44 S4 — review fail-closed typed guards (envelope-strip,
 * int-param, decimal-precision, client-paging).
 *
 * Defect thật ở envelope-strip trước sửa (probe node trực tiếp):
 * - Giá trị hàm được sao nguyên vào object kết quả, nên khóa
 *   `toJSON` hàm sống sót qua bước cắt và JSON.stringify gọi nó
 *   lúc serialize: payload {keyword, toJSON: () => ({Token,
 *   OrganizeId})} gửi upstream đúng khóa dự trữ mà bước cắt
 *   tưởng đã bỏ — bypass fail-open.
 * - Object không phải plain object (Date/Map/Set/class) bị
 *   Object.entries biến thành {} rỗng giả lặng lẽ (Date mất ISO
 *   string), BigInt/NaN/Infinity chỉ lộ ở serialize thành lỗi
 *   khó hiểu hoặc null giả, cấu trúc sâu quá trần 64 bị cắt
 *   thành {}/[] rỗng giả thay vì lỗi rõ — query lọc sâu bị cắt
 *   cụt có thể thành query không lọc phía upstream.
 * Nay sai shape ném TypeError rõ ràng; dữ liệu JSON hợp lệ
 * (plain object/mảng/vô hướng hữu hạn, khóa dự trữ lồng mọi
 * cấp, __proto__, vòng/dùng chung tham chiếu) giữ nguyên.
 * Ba helper còn lại không có defect: bổ sung ca biên chưa phủ
 * (tràn safe-integer hai phía, chữ số Unicode, decimal
 * subnormal/tràn exponent, trang cuối/trang vượt/tổng thật).
 */

describe('vòng 44 S4 stripEnvelopeKeys fail-closed', () => {
  it('toJSON hàm không tái chèn khóa dự trữ lúc serialize', () => {
    const evil = {
      keyword: 'x',
      toJSON: () => ({ Token: 'gia', OrganizeId: 'org-khac' }),
    };
    expect(() => stripEnvelopeKeys(evil)).toThrow(TypeError);
    const nested = { queryParams: { toJSON: () => ({ Token: 'gia' }) } };
    expect(() => stripEnvelopeKeys(nested)).toThrow(TypeError);
    const inArray = [{ toJSON: () => ({ identitySig: 'gia' }) }];
    expect(() => stripEnvelopeKeys(inArray)).toThrow(TypeError);
  });

  it('hàm/symbol/BigInt/NaN/Infinity ném lỗi rõ, không null/rỗng giả', () => {
    expect(() => stripEnvelopeKeys({ a: () => 1 })).toThrow(TypeError);
    expect(() => stripEnvelopeKeys([Symbol('s')])).toThrow(TypeError);
    expect(() => stripEnvelopeKeys({ a: 10n })).toThrow(TypeError);
    expect(() => stripEnvelopeKeys({ page: Number.NaN })).toThrow(TypeError);
    expect(() =>
      stripEnvelopeKeys({ page: Number.POSITIVE_INFINITY }),
    ).toThrow(TypeError);
    expect(() =>
      stripEnvelopeKeys([Number.NEGATIVE_INFINITY]),
    ).toThrow(TypeError);
  });

  it('object không plain (Date/Map/Set/class) ném lỗi, không thành {} giả', () => {
    expect(() =>
      stripEnvelopeKeys({ d: new Date('2026-01-01T00:00:00Z') }),
    ).toThrow(TypeError);
    expect(() =>
      stripEnvelopeKeys({ m: new Map([['Token', 'gia']]) }),
    ).toThrow(TypeError);
    expect(() => stripEnvelopeKeys({ s: new Set([1]) })).toThrow(TypeError);
    class Foo {
      Token = 'gia';
      a = 1;
    }
    expect(() => stripEnvelopeKeys({ f: new Foo() })).toThrow(TypeError);
    expect(() => stripEnvelopeKeys(new Date())).toThrow(TypeError);
  });

  it('trần sâu 64 cắt rỗng theo hợp đồng vòng 24, không rò khóa dự trữ', () => {
    let deep: Record<string, unknown> = { identitySig: 'sig-gia' };
    for (let i = 0; i < 200; i++) deep = { n: deep };
    expect(JSON.stringify(stripEnvelopeKeys(deep))).not.toContain('sig-gia');
    // Sâu trong trần vẫn qua nguyên vẹn.
    let ok: Record<string, unknown> = { leaf: 'giu' };
    for (let i = 0; i < 40; i++) ok = { n: ok };
    expect(JSON.stringify(stripEnvelopeKeys(ok))).toContain('giu');
    // Tham chiếu dùng chung đã cắt ở cấp nông, gặp lại ở cấp sâu
    // vẫn trả bản đã cắt thay vì {} rỗng giả.
    const shared = { code: 'A1' };
    let deepShared: Record<string, unknown> = { shared };
    for (let i = 0; i < 63; i++) deepShared = { n: deepShared };
    const out = stripEnvelopeKeys({ shared, deepShared }) as Record<
      string,
      unknown
    >;
    let node = out['deepShared'] as Record<string, unknown>;
    while (node['n']) node = node['n'] as Record<string, unknown>;
    expect(node['shared']).toBe(out['shared']);
  });

  it('dữ liệu JSON hợp lệ giữ nguyên, khóa dự trữ lồng mọi cấp vẫn bị cắt', () => {
    const data = {
      keyword: 'x',
      Token: 'gia',
      queryParams: { OrganizeId: 'org-khac', offset: 0, limit: 15 },
      rows: [{ identitySig: 'gia', code: 'A1' }, null, true, 1.5, ''],
      nothing: null,
      missing: undefined,
    };
    expect(stripEnvelopeKeys(data)).toEqual({
      keyword: 'x',
      queryParams: { offset: 0, limit: 15 },
      rows: [{ code: 'A1' }, null, true, 1.5, ''],
      nothing: null,
      missing: undefined,
    });
    expect(stripEnvelopeKeys('gatjys')).toBe('gatjys');
    expect(stripEnvelopeKeys(0)).toBe(0);
    expect(stripEnvelopeKeys(null)).toBeNull();
    // Object không prototype (JSON-like) vẫn hợp lệ.
    const bare = Object.create(null) as Record<string, unknown>;
    bare['code'] = 'A1';
    bare['Token'] = 'gia';
    expect(stripEnvelopeKeys(bare)).toEqual({ code: 'A1' });
  });

  it('__proto__/constructor.prototype không ô nhiễm prototype', () => {
    const payload = JSON.parse(
      '{"__proto__":{"polluted":"x"},"constructor":{"prototype":{"polluted":"y"}},"a":1}',
    ) as Record<string, unknown>;
    const out = stripEnvelopeKeys(payload);
    expect(JSON.stringify(out)).not.toContain('"__proto__"');
    expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();
    expect(Object.getPrototypeOf(out)).toBe(Object.prototype);
  });

  it('vòng/dùng chung tham chiếu không đệ quy vô hạn, input không bị sửa', () => {
    const shared: Record<string, unknown> = { code: 'A1', Token: 'gia' };
    const cyclic: Record<string, unknown> = { name: 'root', shared };
    cyclic['self'] = cyclic;
    cyclic['again'] = shared;
    const out = stripEnvelopeKeys(cyclic) as Record<string, unknown>;
    expect(out['self']).toBe(out);
    expect(out['again']).toBe(out['shared']);
    expect(out['shared']).toEqual({ code: 'A1' });
    expect(shared['Token']).toBe('gia');
  });
});

describe('vòng 44 S4 intParamOf biên', () => {
  it('biên safe-integer hai phía: trong trần qua, tràn về fallback', () => {
    expect(intParamOf('9007199254740991', 99)).toBe(9007199254740991);
    expect(intParamOf('9007199254740992', 99)).toBe(99);
    expect(intParamOf('9007199254740993', 99)).toBe(99);
    expect(intParamOf('-9007199254740991', 99)).toBe(-9007199254740991);
    expect(intParamOf('-9007199254740992', 99)).toBe(99);
    expect(intParamOf('9'.repeat(400), 99)).toBe(99);
    expect(intParamOf('0009007199254740991', 99)).toBe(9007199254740991);
    expect(optionalIntParamOf('9007199254740992')).toBeUndefined();
  });

  it('âm/0/007 qua nguyên; thập phân/mũ/hex/dấu cộng/chữ số Unicode về fallback', () => {
    expect(intParamOf('-3', 99)).toBe(-3);
    expect(intParamOf('0', 99)).toBe(0);
    expect(intParamOf('007', 99)).toBe(7);
    expect(intParamOf('  -12  ', 99)).toBe(-12);
    for (const bad of [
      '5.0',
      '5e0',
      '0x10',
      '+5',
      '--5',
      '-',
      '',
      '   ',
      '١٢',
      '１２',
      '5a',
      'a5',
    ]) {
      expect(intParamOf(bad, 99), bad).toBe(99);
      expect(optionalIntParamOf(bad), bad).toBeUndefined();
    }
    expect(optionalIntParamOf('-3')).toBe(-3);
    expect(optionalIntParamOf('0')).toBe(0);
  });
});

describe('vòng 44 S4 decimal-precision biên', () => {
  it('giá trị gửi Number khớp chuỗi đã gõ thì không mất chính xác', () => {
    for (const ok of [
      '1.5000',
      '1e3',
      '+5',
      '.5',
      '5.',
      '-2300',
      '0.1',
      '2.675',
      '1e21',
      '1e-7',
      '5e-324',
      '0e999',
      '-0',
      '007.500',
      '  12.5  ',
    ]) {
      expect(isDecimalText(ok), ok).toBe(true);
      expect(isDecimalPrecisionLost(ok), ok).toBe(false);
    }
  });

  it('làm tròn double/tràn exponent/subnormal bị chặn, dạng lạ bị chặn', () => {
    for (const lost of [
      '9007199254740993',
      '123456789.123456789',
      '1e999',
      '1e-999',
      '4e-324',
      '2.5e-324',
    ]) {
      expect(isDecimalPrecisionLost(lost), lost).toBe(true);
    }
    for (const bad of ['0x10', 'Infinity', '12,5', '1_000', '', '.', 'NaN']) {
      expect(isDecimalText(bad), bad).toBe(false);
      expect(isDecimalPrecisionLost(bad), bad).toBe(true);
    }
  });
});

describe('vòng 44 S4 pageClientRows biên', () => {
  const rows = Array.from({ length: 45 }, (_, i) => i + 1);

  it('trang cuối lẻ, trang vượt cuối rỗng nhưng tổng thật giữ nguyên', () => {
    expect(pageClientRows(rows, 3, 20)).toEqual({
      rows: [41, 42, 43, 44, 45],
      total: 45,
    });
    expect(pageClientRows(rows, 4, 20)).toEqual({ rows: [], total: 45 });
    // Tổng đúng bội kích thước trang: trang cuối đủ, trang sau rỗng.
    expect(pageClientRows(rows.slice(0, 40), 2, 20).rows).toHaveLength(20);
    expect(pageClientRows(rows.slice(0, 40), 3, 20)).toEqual({
      rows: [],
      total: 40,
    });
    // Rỗng thật giữ nguyên tổng 0 ở mọi trang.
    expect(pageClientRows([], 1, 20)).toEqual({ rows: [], total: 0 });
    expect(pageClientRows([], 5, 20)).toEqual({ rows: [], total: 0 });
  });

  it('trang/kích thước không hợp lệ lùi trang 1/kích thước 20, tổng không giả', () => {
    for (const [page, size] of [
      [0, 20],
      [-1, 20],
      [2.5, 20],
      [Number.NaN, 20],
      [Number.POSITIVE_INFINITY, 20],
      [1, 0],
      [1, -5],
      [1, 2.5],
      [1, Number.NaN],
    ] as const) {
      const view = pageClientRows(rows, page, size);
      expect(view.rows, `${page}/${size}`).toEqual(rows.slice(0, 20));
      expect(view.total, `${page}/${size}`).toBe(45);
    }
  });

  it('trang/kích thước khổng lồ không tràn thành tổng giả', () => {
    expect(
      pageClientRows(rows, Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER),
    ).toEqual({ rows: [], total: 45 });
    expect(pageClientRows(rows, 1, Number.MAX_SAFE_INTEGER)).toEqual({
      rows,
      total: 45,
    });
    expect(pageClientRows(rows, 2, Number.MAX_SAFE_INTEGER)).toEqual({
      rows: [],
      total: 45,
    });
  });
});
