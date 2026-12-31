import { describe, expect, it } from 'vitest';
import { stripEnvelopeKeys } from '@/lib/envelope-strip';
import { pageClientRows } from '@/lib/client-paging';
import { intParamOf, optionalIntParamOf } from '@/lib/int-param';
import { hasDuplicateJsonKeys, readJsonBody } from '@/lib/json-body';

/**
 * Vòng 72 S4 web-base-web — typed fail-closed tiếp nối vòng
 * 64–71 (secret/prototype/duplicate-key). Chuẩn hóa khóa mới
 * hạ hoa-thường + bỏ dấu phân cách ASCII nên khóa bí mật viết
 * dạng Unicode tương thích (toàn chiều/ô tròn/chữ toán học,
 * NFKC về ASCII) hoặc chèn ký tự định dạng vô hình (zero-width,
 * word joiner, gạch mềm) vẫn đi nguyên văn trong Data upstream,
 * khóa trùng chỉ khác dạng tương thích/tổ hợp (ｎａｍｅ/name,
 * café NFC/NFD, ﬁeld/field) không bị coi trùng, khóa chứa ký
 * tự định dạng/C1 vô hình bị .NET bind bỏ lặng thành trường
 * thiếu giả, và họ bí mật nằm giữa tên khóa (awsSecretAccessKey,
 * userCredentials, authCookieValue, userSession, userJwt, csrf,
 * connectionString, decryptionKey) chưa bị cắt vì chính sách
 * mới xét tiền tố/hậu tố. client-paging đọc lát trực tiếp trên
 * mảng gốc nên getter phần tử sửa mảng giữa chừng cho lát có lỗ
 * lệch tổng thật. json-body giữ tham chiếu chunk tới lúc ghép
 * nên producer sửa byte sau khi đọc đổi được nội dung đã qua
 * trần/kiểm tra, chunk giả {byteLength:0} được tính là chunk
 * rỗng, trần chunk rỗng chỉ tính liên tiếp nên chèn byte thật
 * giữa chừng quay vòng vô hạn, và khóa body đệm trắng/rỗng/
 * điều khiển/định dạng hoặc trùng dạng tương thích vẫn qua.
 * Giữ []/0/null/false thật, Password/mustChangePassword,
 * secretaryName/sortKey/rowKey, khóa map khoảng trắng trong và
 * khóa tiếng Việt, chuỗi giá trị có ZWJ, trang vượt cuối rỗng
 * + tổng thật, hai biến thể hoa-thường hợp lệ ở response
 * upstream (userId/UserId) không bị coi trùng.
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

describe('vòng 72 S4 envelope-strip Unicode tương thích/định dạng', () => {
  it('cắt khóa bí mật/prototype dạng toàn chiều/ô tròn/chữ toán học/chèn ký tự vô hình', () => {
    expect(
      stripEnvelopeKeys({
        'ａｃｃｅｓｓＴｏｋｅｎ': 'x',
        'ⓣⓞⓚⓔⓝ': 'x',
        '𝐭𝐨𝐤𝐞𝐧': 'x',
        '＿＿ｐｒｏｔｏ＿＿': 'x',
        'to\u200bken': 'x',
        'access\u2060Token': 'x',
        '\u00adsecret': 'x',
        nested: [{ 'ｉｄｅｎｔｉｔｙＳｉｇ': 'x', keep: 0 }],
        keep: null,
      }),
    ).toEqual({ nested: [{ keep: 0 }], keep: null });
    // Khóa dự trữ trùng dạng tương thích vẫn cắt lặng cả hai.
    expect(
      stripEnvelopeKeys({ 'ｔｏｋｅｎ': 'x', token: 'y', keep: [] }),
    ).toEqual({ keep: [] });
  });

  it('cắt họ bí mật nằm giữa tên khóa, giữ secretary/sortKey/Password thật', () => {
    expect(
      stripEnvelopeKeys({
        awsSecretAccessKey: 'x',
        userCredentials: 'x',
        authCookieValue: 'x',
        userApiKeyValue: 'x',
        userSession: 'x',
        userJwt: 'x',
        csrf: 'x',
        xsrfValue: 'x',
        connectionString: 'x',
        decryptionKey: 'x',
        cipherKey: 'x',
        userPasswdValue: 'x',
        secretaryName: 'Thư ký',
        sortKey: 'px',
        rowKey: 'r1',
        Password: 'md5-that',
        mustChangePassword: false,
        keep: 0,
      }),
    ).toEqual({
      secretaryName: 'Thư ký',
      sortKey: 'px',
      rowKey: 'r1',
      Password: 'md5-that',
      mustChangePassword: false,
      keep: 0,
    });
  });

  it('khóa trùng dạng tương thích/tổ hợp ném, khóa tiếng Việt/map thật giữ nguyên', () => {
    for (const bad of [
      { 'ｎａｍｅ': 1, name: 2 },
      { 'café': 1, 'cafe\u0301': 2 },
      { 'ﬁeld': 1, field: 2 },
    ]) {
      expect(() => stripEnvelopeKeys(bad)).toThrow(TypeError);
    }
    expect(
      stripEnvelopeKeys({ 'Tên khoa': 'Nội', 'Quang Ninh': 1, keep: false }),
    ).toEqual({ 'Tên khoa': 'Nội', 'Quang Ninh': 1, keep: false });
  });

  it('khóa chứa ký tự định dạng/C1 vô hình ném, giá trị chuỗi có ZWJ giữ nguyên', () => {
    for (const bad of [
      { 'na\u200bme': 'x' },
      { 'name\u202e': 'x' },
      { 'na\u0085me': 'x' },
      { 'name\ufe0f': 'x' },
    ]) {
      expect(() => stripEnvelopeKeys(bad)).toThrow(TypeError);
    }
    expect(
      stripEnvelopeKeys({ ghiChu: 'gia\u200dđình', keep: 0 }),
    ).toEqual({ ghiChu: 'gia\u200dđình', keep: 0 });
  });
});

describe('vòng 72 S4 client-paging snapshot', () => {
  it('getter phần tử sửa mảng giữa chừng ném thay vì lát có lỗ lệch tổng', () => {
    const rows: unknown[] = ['a', 'b', 'c'];
    Object.defineProperty(rows, '0', {
      enumerable: true,
      configurable: true,
      get() {
        rows.length = 1;
        return 'a';
      },
    });
    expect(() => pageClientRows(rows, 1, 20)).toThrow(TypeError);
  });

  it('[] tổng 0 và trang vượt cuối rỗng + tổng thật giữ nguyên', () => {
    expect(pageClientRows([], 1, 20)).toEqual({ rows: [], total: 0 });
    expect(pageClientRows([0, null, false], 9, 20)).toEqual({
      rows: [],
      total: 3,
    });
    expect(pageClientRows([0, null, false], 1, 2)).toEqual({
      rows: [0, null],
      total: 3,
    });
  });
});

describe('vòng 72 S4 json-body khóa/chunk snapshot', () => {
  it('khóa body đệm trắng/rỗng/điều khiển/định dạng/trùng tương thích invalid', async () => {
    for (const text of [
      '{" name ":1}',
      '{"":1}',
      '{"na\\u0000me":1}',
      '{"na\\u200bme":1}',
      '{"na\\u0085me":1}',
      '{"ｎａｍｅ":1,"name":2}',
      '{"café":1,"cafe\\u0301":2}',
      '{"nested":{" name ":1}}',
    ]) {
      expect(await readJsonBody(streamRequest(text), 1024)).toEqual({
        ok: false,
        reason: 'invalid',
      });
    }
    // Khóa map khoảng trắng trong/tiếng Việt và []/0/null thật giữ nguyên.
    expect(
      await readJsonBody(streamRequest('{"Quang Ninh":0,"Tên":null}'), 1024),
    ).toEqual({ ok: true, value: { 'Quang Ninh': 0, 'Tên': null } });
    expect(await readJsonBody(streamRequest('[]'), 1024)).toEqual({
      ok: true,
      value: [],
    });
    expect(await readJsonBody(streamRequest('0'), 1024)).toEqual({
      ok: true,
      value: 0,
    });
    expect(await readJsonBody(streamRequest('null'), 1024)).toEqual({
      ok: true,
      value: null,
    });
    // Đường response upstream duplicate-only không đổi hợp đồng vòng 70.
    expect(hasDuplicateJsonKeys('{"userId":1,"UserId":2}')).toBe(false);
    expect(hasDuplicateJsonKeys('{" name ":1}')).toBe(false);
    expect(hasDuplicateJsonKeys('{"name":1,"name":2}')).toBe(true);
  });

  it('chunk bị producer sửa byte sau khi đọc không đổi nội dung đã nhận', async () => {
    const chunk = enc('{"a":1}');
    let pulls = 0;
    const req = {
      headers: new Headers(),
      body: new ReadableStream<Uint8Array>({
        pull(controller) {
          pulls += 1;
          if (pulls === 1) {
            controller.enqueue(chunk);
          } else {
            chunk.set(enc('{"a":2}'));
            controller.close();
          }
        },
      }),
    };
    expect(await readJsonBody(req, 1024)).toEqual({
      ok: true,
      value: { a: 1 },
    });
  });

  it('chunk giả không phải Uint8Array invalid kể cả byteLength 0', async () => {
    const req = {
      headers: new Headers(),
      body: new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(
            { byteLength: 0 } as unknown as Uint8Array,
          );
          controller.enqueue(enc('{"a":0}'));
          controller.close();
        },
      }),
    };
    expect(await readJsonBody(req, 1024)).toEqual({
      ok: false,
      reason: 'invalid',
    });
  });

  it('trần chunk rỗng tính tổng tích lũy, không quay vòng bằng byte chèn giữa', async () => {
    const req = {
      headers: new Headers(),
      body: new ReadableStream<Uint8Array>({
        start(controller) {
          for (let i = 0; i < 600; i += 1) {
            controller.enqueue(new Uint8Array(0));
          }
          controller.enqueue(enc('{"a":0}'));
          for (let i = 0; i < 600; i += 1) {
            controller.enqueue(new Uint8Array(0));
          }
          controller.close();
        },
      }),
    };
    expect(await readJsonBody(req, 1024)).toEqual({
      ok: false,
      reason: 'invalid',
    });
  });
});

describe('vòng 72 S4 int-param giữ hợp đồng Unicode', () => {
  it('số toàn chiều/zero-width về fallback, 0/-0 thật giữ nguyên', () => {
    expect(intParamOf('７', 9)).toBe(9);
    expect(intParamOf('7\u200b', 9)).toBe(9);
    expect(Object.is(intParamOf('-0', 9), 0)).toBe(true);
    expect(optionalIntParamOf('0')).toBe(0);
    expect(optionalIntParamOf('７')).toBeUndefined();
  });
});
