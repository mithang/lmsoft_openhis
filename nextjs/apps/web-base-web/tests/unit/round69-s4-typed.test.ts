import { describe, expect, it } from 'vitest';
import { stripEnvelopeKeys } from '@/lib/envelope-strip';
import { pageClientRows } from '@/lib/client-paging';
import { intParamOf, optionalIntParamOf } from '@/lib/int-param';
import { readJsonBody } from '@/lib/json-body';

/**
 * Vòng 69 S4 web-base-web — typed fail-closed cho bốn helper
 * dùng chung còn lỏng sau vòng 44/47: khóa bí mật biến thể
 * (accessToken/sessionId/cookie/authorization/apiKey/secret…)
 * và khóa prototype vẫn đi nguyên văn trong Data upstream,
 * mảng thưa thành null giả, khóa trùng khác hoa-thường mơ hồ
 * khi .NET bind, khóa symbol/không liệt kê bị bỏ lặng;
 * pageClientRows nhận chuỗi/mảng thưa thành tổng giả;
 * intParamOf trả -0 và fallback không nguyên/Infinity thành
 * trang giả; readJsonBody trần NaN/Infinity là không trần,
 * Content-Length lệch thật vẫn qua, khóa JSON trùng bị
 * JSON.parse nuốt lặng (khóa sau thắng), số 1e999 thành
 * Infinity rồi serialize thành null giả, nguyên vượt
 * safe-integer mất chính xác, lồng quá sâu và surrogate lẻ
 * qua nguyên văn, chunk không phải Uint8Array làm tổng NaN.
 * Giữ nguyên []/0/null/false thật, Password của CheckPwd và
 * cờ mustChangePassword, fallback NaN làm sentinel của caller.
 */

const enc = (s: string) => new TextEncoder().encode(s);

function streamRequest(
  chunks: Uint8Array[],
  headers: Record<string, string> = {},
) {
  return {
    headers: new Headers(headers),
    body: new ReadableStream<Uint8Array>({
      start(controller) {
        for (const c of chunks) controller.enqueue(c);
        controller.close();
      },
    }),
  };
}

describe('vòng 69 S4 stripEnvelopeKeys khóa bí mật/prototype/trùng', () => {
  it('cắt khóa bí mật biến thể mọi cấp, giữ Password/mustChangePassword thật', () => {
    const out = stripEnvelopeKeys({
      Username: '000000',
      Password: 'md5-that',
      mustChangePassword: true,
      accessToken: 'x',
      refresh_token: 'x',
      authToken: 'x',
      sessionId: 'x',
      session_cookie: 'x',
      Authorization: 'x',
      'x-api-key': 'x',
      appSecret: 'x',
      client_secret: 'x',
      jwtSecret: 'x',
      userSecretkey: 'x',
      identity_sig: 'x',
      organize_id: 'x',
      nested: [{ csrfToken: 'x', privateKey: 'x', keep: 0 }],
      keepNull: null,
      keepEmpty: [] as unknown[],
    });
    expect(out).toEqual({
      Username: '000000',
      Password: 'md5-that',
      mustChangePassword: true,
      nested: [{ keep: 0 }],
      keepNull: null,
      keepEmpty: [],
    });
  });

  it('cắt constructor/prototype/__defineGetter__ lồng nhau', () => {
    const out = stripEnvelopeKeys({
      a: { constructor: { prototype: { polluted: 1 } }, keep: 'giu' },
      prototype: 'x',
      __defineGetter__: 'x',
    }) as Record<string, unknown>;
    expect(out).toEqual({ a: { keep: 'giu' } });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('mảng thưa, mảng có thuộc tính lạ, khóa symbol/không liệt kê đều ném', () => {
    const sparse = [1, , 3] as unknown[];
    expect(() => stripEnvelopeKeys({ a: sparse })).toThrow(TypeError);
    const extra = [1, 2] as unknown[] & Record<string, unknown>;
    extra.note = 'x';
    expect(() => stripEnvelopeKeys(extra)).toThrow(TypeError);
    expect(() =>
      stripEnvelopeKeys({ [Symbol('s')]: 'x', keep: 1 }),
    ).toThrow(TypeError);
    const hidden: Record<string, unknown> = { keep: 1 };
    Object.defineProperty(hidden, 'secretNote', {
      value: 'x',
      enumerable: false,
    });
    expect(() => stripEnvelopeKeys(hidden)).toThrow(TypeError);
  });

  it('khóa trùng khác hoa-thường ném, khóa dự trữ trùng vẫn cắt lặng', () => {
    expect(() => stripEnvelopeKeys({ Name: 'a', name: 'b' })).toThrow(
      TypeError,
    );
    expect(() =>
      stripEnvelopeKeys({ nested: { Id: '1', ID: '2' } }),
    ).toThrow(TypeError);
    expect(stripEnvelopeKeys({ Token: 'x', token: 'y', keep: 0 })).toEqual({
      keep: 0,
    });
  });
});

describe('vòng 69 S4 pageClientRows sai shape', () => {
  it('rows không phải mảng hoặc mảng thưa ném thay vì tổng giả', () => {
    expect(() =>
      pageClientRows('abc' as unknown as unknown[], 1, 20),
    ).toThrow(TypeError);
    expect(() =>
      pageClientRows(null as unknown as unknown[], 1, 20),
    ).toThrow(TypeError);
    expect(() =>
      pageClientRows({ length: 3 } as unknown as unknown[], 1, 20),
    ).toThrow(TypeError);
    expect(() => pageClientRows([1, , 3] as unknown[], 1, 20)).toThrow(
      TypeError,
    );
  });

  it('giữ []/tổng 0 thật, trang âm/NaN lùi trang 1 như hợp đồng cũ', () => {
    expect(pageClientRows([], 1, 20)).toEqual({ rows: [], total: 0 });
    expect(pageClientRows([1, 2, 3], -2, 2)).toEqual({
      rows: [1, 2],
      total: 3,
    });
    expect(pageClientRows([1, 2, 3], Number.NaN, Number.NaN)).toEqual({
      rows: [1, 2, 3],
      total: 3,
    });
  });
});

describe('vòng 69 S4 intParamOf biên còn lại', () => {
  it('-0 chuẩn hóa thành 0 thật, chuỗi số quá dài về fallback', () => {
    expect(Object.is(intParamOf('-0', 1), 0)).toBe(true);
    expect(Object.is(optionalIntParamOf('-0'), 0)).toBe(true);
    expect(intParamOf('0000000000000001', 9)).toBe(1);
    expect(intParamOf(`${'0'.repeat(100)}1`, 9)).toBe(9);
    expect(intParamOf(5 as unknown as string, 9)).toBe(9);
    expect(intParamOf(['5'] as unknown as string, 9)).toBe(9);
  });

  it('fallback không nguyên/Infinity ném, NaN sentinel và 0 thật giữ', () => {
    expect(() => intParamOf('abc', 1.5)).toThrow(TypeError);
    expect(() => intParamOf('abc', Number.POSITIVE_INFINITY)).toThrow(
      TypeError,
    );
    expect(() => intParamOf('abc', 2 ** 53)).toThrow(TypeError);
    expect(Number.isNaN(intParamOf('abc', Number.NaN))).toBe(true);
    expect(intParamOf('abc', 0)).toBe(0);
    expect(intParamOf('-3', 1)).toBe(-3);
  });
});

describe('vòng 69 S4 readJsonBody fail-closed tiếp', () => {
  it('trần không phải nguyên dương hữu hạn ném thay vì mất trần', async () => {
    for (const cap of [Number.NaN, Number.POSITIVE_INFINITY, 0, -1, 1.5]) {
      await expect(
        readJsonBody(streamRequest([enc('{}')]), cap),
      ).rejects.toThrow(TypeError);
    }
  });

  it('Content-Length lệch số byte thật là invalid, khớp thì qua', async () => {
    await expect(
      readJsonBody(
        streamRequest([enc('{}')], { 'content-length': '100' }),
        1024,
      ),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
    await expect(
      readJsonBody(
        streamRequest([enc('{"a":1}')], { 'content-length': '2' }),
        1024,
      ),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
    await expect(
      readJsonBody(
        streamRequest([enc('{}')], { 'content-length': '2' }),
        1024,
      ),
    ).resolves.toEqual({ ok: true, value: {} });
  });

  it('khóa JSON trùng (kể cả escape) invalid, khóa giống ở object anh em qua', async () => {
    await expect(
      readJsonBody(streamRequest([enc('{"a":1,"a":2}')]), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
    await expect(
      readJsonBody(
        streamRequest([enc('{"Token":"x","\\u0054oken":"y"}')]),
        1024,
      ),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
    await expect(
      readJsonBody(
        streamRequest([enc('{"x":{"a":1,"a":2}}')]),
        1024,
      ),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
    await expect(
      readJsonBody(
        streamRequest([enc('{"x":{"a":1},"y":{"a":2},"z":null,"w":[]}')]),
        1024,
      ),
    ).resolves.toEqual({
      ok: true,
      value: { x: { a: 1 }, y: { a: 2 }, z: null, w: [] },
    });
  });

  it('số không hữu hạn/vượt safe-integer invalid, 0/âm thật giữ', async () => {
    for (const bad of ['{"a":1e999}', '{"a":9007199254740993}', '{"a":1e21}']) {
      await expect(
        readJsonBody(streamRequest([enc(bad)]), 1024),
      ).resolves.toEqual({ ok: false, reason: 'invalid' });
    }
    await expect(
      readJsonBody(
        streamRequest([enc('{"a":0,"b":-3,"c":1.5,"d":9007199254740991}')]),
        1024,
      ),
    ).resolves.toEqual({
      ok: true,
      value: { a: 0, b: -3, c: 1.5, d: 9007199254740991 },
    });
  });

  it('lồng quá 64 cấp và surrogate lẻ invalid, cặp surrogate thật qua', async () => {
    const deep = `${'['.repeat(65)}${']'.repeat(65)}`;
    await expect(
      readJsonBody(streamRequest([enc(deep)]), 4096),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
    await expect(
      readJsonBody(streamRequest([enc('{"a":"\\ud800"}')]), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
    await expect(
      readJsonBody(streamRequest([enc('{"a":"\\ud83d\\ude00"}')]), 1024),
    ).resolves.toEqual({ ok: true, value: { a: '\u{1F600}' } });
  });

  it('chunk không phải Uint8Array và chunk rỗng vô hạn đều invalid', async () => {
    const badChunk = {
      headers: new Headers(),
      body: new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue('{}' as unknown as Uint8Array);
          controller.close();
        },
      }),
    };
    await expect(readJsonBody(badChunk, 1024)).resolves.toEqual({
      ok: false,
      reason: 'invalid',
    });
    const empties = Array.from({ length: 2000 }, () => new Uint8Array(0));
    await expect(
      readJsonBody(streamRequest([...empties, enc('{}')]), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
  });
});
