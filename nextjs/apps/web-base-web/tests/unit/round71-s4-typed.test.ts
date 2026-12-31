import { describe, expect, it } from 'vitest';
import { stripEnvelopeKeys } from '@/lib/envelope-strip';
import { pageClientRows } from '@/lib/client-paging';
import { intParamOf, optionalIntParamOf } from '@/lib/int-param';
import { readJsonBody } from '@/lib/json-body';

/**
 * Vòng 71 S4 web-base-web — typed fail-closed tiếp nối vòng
 * 68–70, chỉ bốn helper thuần còn lại trong phạm vi:
 * envelope-strip mới chốt khóa trùng khác hoa-thường nên
 * {"user_name","userName"} (trùng sau chuẩn hóa dấu phân cách
 * như chính sách cắt khóa dự trữ) vẫn đi upstream mơ hồ, khóa
 * đệm trắng/rỗng/ký tự điều khiển ({" name ":..}) bị .NET
 * bind bỏ lặng thành trường thiếu giả mà BFF tưởng đã gửi,
 * chuỗi surrogate lẻ đi nguyên văn thành ký tự thay thế giả
 * phía upstream, -0 giữ nguyên khác 0 thật, khóa
 * masterKey/sshKey/gpgKey chưa thuộc họ bí mật bị cắt.
 * client-paging chưa chốt thuộc tính lạ/symbol trên mảng rows
 * và slice bị ghi đè trả lát giả lệch tổng thật. int-param
 * dùng trim() nên đệm BOM/NBSP/khoảng trắng Unicode được
 * nhận thành số trong khi đệm zero-width bị loại — không
 * nhất quán, tham số hỏng phải về fallback. json-body mới
 * chốt tràn dưới thành 0 và nguyên vượt safe-integer nên số
 * thập phân mất chính xác (0.12345678901234567890,
 * 2.5e-324 làm tròn thành số subnormal nhỏ nhất) vẫn thành
 * giá trị giả, khóa trùng sau chuẩn hóa dấu phân cách chưa
 * invalid, -0 trả nguyên khác 0 thật, Content-Length đệm
 * NBSP được trim() nhận lặng. Giữ []/0/null/false thật,
 * Password/mustChangePassword, khóa map có khoảng trắng
 * trong, số thập phân biểu diễn đúng (1.50, 1e2, 5e-324),
 * trang vượt cuối rỗng + tổng thật.
 */

const enc = (s: string) => new TextEncoder().encode(s);
function streamRequest(
  text: string,
  headers: Record<string, string> = {},
) {
  return {
    headers: new Headers(headers),
    body: new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(enc(text));
        controller.close();
      },
    }),
  };
}

describe('vòng 71 S4 envelope-strip khóa trùng chuẩn hóa/đệm trắng', () => {
  it('khóa trùng sau chuẩn hóa dấu phân cách ném, khóa dự trữ trùng vẫn cắt lặng', () => {
    expect(() =>
      stripEnvelopeKeys({ user_name: 'a', userName: 'b' }),
    ).toThrow(TypeError);
    expect(() =>
      stripEnvelopeKeys({ nested: { 'create-time': 1, createTime: 2 } }),
    ).toThrow(TypeError);
    expect(
      stripEnvelopeKeys({ 'access-token': 'x', accessToken: 'y', keep: 0 }),
    ).toEqual({ keep: 0 });
    // Khóa map có khoảng trắng trong và khóa khác nhau thật giữ nguyên.
    expect(
      stripEnvelopeKeys({ 'Quang Ninh': 1, userName: 'a', userCode: 'b' }),
    ).toEqual({ 'Quang Ninh': 1, userName: 'a', userCode: 'b' });
  });

  it('khóa đệm trắng/rỗng/ký tự điều khiển ném thay vì bị .NET bỏ lặng', () => {
    for (const bad of [
      { ' name ': 'x' },
      { '': 'x' },
      { '   ': 'x' },
      { 'na\u0000me': 'x' },
      { 'na\tme': 'x' },
    ]) {
      expect(() => stripEnvelopeKeys(bad)).toThrow(TypeError);
    }
    // Khóa dự trữ đệm trắng vẫn cắt lặng như vòng 70.
    expect(stripEnvelopeKeys({ ' token ': 'x', keep: null })).toEqual({
      keep: null,
    });
  });

  it('surrogate lẻ trong giá trị/khóa ném, cặp surrogate và []/0/null thật giữ', () => {
    expect(() => stripEnvelopeKeys({ note: 'abc\ud800' })).toThrow(
      TypeError,
    );
    expect(() => stripEnvelopeKeys({ ['k\udc00']: 1 })).toThrow(TypeError);
    expect(() => stripEnvelopeKeys('abc\ud800')).toThrow(TypeError);
    expect(
      stripEnvelopeKeys({
        note: 'ok \u{1F600}',
        keep: 0,
        none: null,
        empty: [] as unknown[],
      }),
    ).toEqual({ note: 'ok \u{1F600}', keep: 0, none: null, empty: [] });
  });

  it('-0 chuẩn hóa thành 0 thật mọi cấp', () => {
    const out = stripEnvelopeKeys({
      a: -0,
      list: [-0, 0],
      nested: { b: -0 },
    }) as { a: number; list: number[]; nested: { b: number } };
    expect(Object.is(out.a, 0)).toBe(true);
    expect(Object.is(out.list[0], 0)).toBe(true);
    expect(Object.is(out.nested.b, 0)).toBe(true);
    expect(Object.is(stripEnvelopeKeys(-0), 0)).toBe(true);
  });

  it('cắt masterKey/sshKey/gpgKey, giữ Password/mustChangePassword/sortKey thật', () => {
    expect(
      stripEnvelopeKeys({
        Password: 'md5-that',
        mustChangePassword: false,
        masterKey: 'x',
        ssh_key: 'x',
        userGpgKey: 'x',
        pgpKeyValue: 'x',
        sortKey: 'px',
        keep: 0,
      }),
    ).toEqual({
      Password: 'md5-that',
      mustChangePassword: false,
      sortKey: 'px',
      keep: 0,
    });
  });
});

describe('vòng 71 S4 client-paging thuộc tính lạ trên rows', () => {
  it('rows có thuộc tính lạ/symbol/slice ghi đè ném thay vì lát giả', () => {
    const extra = [1, 2, 3] as unknown[] & Record<string, unknown>;
    extra.total = 999;
    expect(() => pageClientRows(extra, 1, 2)).toThrow(TypeError);
    const symbolRows = [1, 2] as unknown[];
    (symbolRows as unknown as Record<symbol, unknown>)[Symbol('s')] = 'x';
    expect(() => pageClientRows(symbolRows, 1, 2)).toThrow(TypeError);
    const overridden = [1, 2, 3] as unknown[] & Record<string, unknown>;
    overridden.slice = () => [999];
    expect(() => pageClientRows(overridden, 1, 2)).toThrow(TypeError);
  });

  it('giữ []/tổng 0 thật và trang vượt cuối rỗng + tổng thật', () => {
    expect(pageClientRows([], 1, 20)).toEqual({ rows: [], total: 0 });
    expect(pageClientRows([1, 2, 3], 9, 2)).toEqual({ rows: [], total: 3 });
    expect(pageClientRows([1, 2, 3], 2, 2)).toEqual({ rows: [3], total: 3 });
  });
});

describe('vòng 71 S4 int-param đệm Unicode', () => {
  it('đệm BOM/NBSP/khoảng trắng Unicode về fallback, đệm ASCII và 0 thật giữ', () => {
    expect(intParamOf('\ufeff7', 1)).toBe(1);
    expect(intParamOf('\u00a07\u00a0', 1)).toBe(1);
    expect(intParamOf('\u20037', 1)).toBe(1);
    expect(optionalIntParamOf('\u00a07')).toBeUndefined();
    expect(intParamOf(' 7 ', 1)).toBe(7);
    expect(intParamOf('\t7\n', 1)).toBe(7);
    expect(intParamOf('0', 1)).toBe(0);
    expect(intParamOf('-3', 1)).toBe(-3);
  });
});

describe('vòng 71 S4 json-body thập phân mất chính xác/trùng chuẩn hóa', () => {
  it('số thập phân mất chính xác invalid, số biểu diễn đúng và 0/null/[] qua', async () => {
    for (const bad of [
      '{"a":0.12345678901234567890}',
      '{"a":2.5e-324}',
      '{"a":123.456000000000001}',
    ]) {
      await expect(readJsonBody(streamRequest(bad), 1024)).resolves.toEqual({
        ok: false,
        reason: 'invalid',
      });
    }
    await expect(
      readJsonBody(
        streamRequest(
          '{"a":1.50,"b":1e2,"c":5e-324,"d":0,"e":null,"f":[],"g":0.0000001,"h":15e-1}',
        ),
        1024,
      ),
    ).resolves.toEqual({
      ok: true,
      value: { a: 1.5, b: 100, c: 5e-324, d: 0, e: null, f: [], g: 1e-7, h: 1.5 },
    });
  });

  it('khóa trùng sau chuẩn hóa dấu phân cách invalid, khóa anh em qua', async () => {
    await expect(
      readJsonBody(streamRequest('{"user_name":"a","userName":"b"}'), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
    await expect(
      readJsonBody(streamRequest('{"x":{"create-time":1,"createTime":2}}'), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
    await expect(
      readJsonBody(
        streamRequest('{"x":{"userName":"a"},"y":{"user_name":"b"},"z":0}'),
        1024,
      ),
    ).resolves.toEqual({
      ok: true,
      value: { x: { userName: 'a' }, y: { user_name: 'b' }, z: 0 },
    });
  });

  it('-0 trong body chuẩn hóa thành 0 thật', async () => {
    const res = await readJsonBody(
      streamRequest('{"a":-0,"b":[-0.0],"c":0}'),
      1024,
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      const value = res.value as { a: number; b: number[]; c: number };
      expect(Object.is(value.a, 0)).toBe(true);
      expect(Object.is(value.b[0], 0)).toBe(true);
      expect(Object.is(value.c, 0)).toBe(true);
    }
  });

  it('Content-Length đệm NBSP invalid, khớp đúng số byte thì qua', async () => {
    const nbspDeclared = {
      headers: {
        get: (name: string) =>
          name.toLowerCase() === 'content-length' ? '\u00a02' : null,
      } as unknown as Headers,
      body: new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(enc('{}'));
          controller.close();
        },
      }),
    };
    await expect(readJsonBody(nbspDeclared, 1024)).resolves.toEqual({
      ok: false,
      reason: 'invalid',
    });
    await expect(
      readJsonBody(streamRequest('{}', { 'content-length': '2' }), 1024),
    ).resolves.toEqual({ ok: true, value: {} });
  });
});
