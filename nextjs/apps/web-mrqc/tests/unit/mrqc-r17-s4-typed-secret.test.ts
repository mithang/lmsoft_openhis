import { deflateRawSync, gunzipSync, gzipSync, inflateRawSync, inflateSync, deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { QcItemSchema } from '@/lib/mrqc-api';
import { hasNonNullSecretField } from '@/lib/secret-guard';
import { snapshotPayloadValue, stripPayload } from '@/lib/strip-payload';

/**
 * mrqc vòng 17 S4 — residual vòng 16: bí mật non-null bọc trong
 * gzip/zlib/raw-deflate (base64/hex/TypedArray), base85 (Ascii85
 * có/không <~ ~> và b85 RFC 1924), XOR 1 byte (rồi base64/hex/chuỗi
 * thô, kể cả XOR trên gzip), mã hóa lồng nhau (base64 của base64,
 * base85 của gzip) từng không giải được ở gốc nên guard coi như
 * text thường, strip giữ nguyên văn chứa bí mật. Cùng họ Proxy
 * ownKeys còn sót: khóa chứa bí mật tên lành tính bị giấu
 * (data/meta/payload/config/auth...), tên credential biến thể ngoài
 * danh sách probe vòng 16 (myToken/tokenValue/xApiKey/...),
 * ownKeys lật sau vài lần liệt kê đầu. Nay giải mã đồng bộ thuần
 * JS (không node:zlib — lib dùng cả phía client), probe mở rộng +
 * liệt kê đối chiếu nhiều lượt, fail-closed mọi cửa.
 * KHÔNG phá lành tính: cùng các lớp mã hóa trên chứa JSON lành
 * tính (token:null, []/0/null/false thật, tiếng Việt) giữ nguyên
 * văn; proxy trung thực, khóa chứa lành tính bị giấu, []/0/null/
 * false giữ nguyên. Residual không đóng được mà vẫn giữ lành tính:
 * XOR khóa lặp nhiều byte không biết khóa, khóa giấu tên tùy ý
 * ngoài probe, trap đếm lật sau mọi lượt đối chiếu (snapshot/strip
 * vẫn chốt bản sao nên consumer hai cửa đó không giữ proxy gốc).
 */
const SECRET_JSON = '{"token":"SECRETVAL","xm":"Nguyễn Văn A","px":0}';
const BENIGN_JSON =
  '{"xm":"Nguyễn Văn A","px":0,"flag":false,"empty":[],"nothing":null}';
const benign = {
  name: 'Hạng mục 🏥', score: 0, flag: false, empty: [], nothing: null,
  publicKey: 'pub', author: 'Tác giả', shipping: false, monkey: [],
};

const b64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64');
const hex = (bytes: Uint8Array) => Buffer.from(bytes).toString('hex');
const utf8 = (s: string) => new TextEncoder().encode(s);

function encode85(bytes: Uint8Array, alphabet: string, padChar: string): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 4) {
    const chunk = bytes.slice(i, i + 4);
    const padded = new Uint8Array(4);
    padded.set(chunk);
    let value = padded[0] * 2 ** 24 + padded[1] * 2 ** 16 + padded[2] * 256 + padded[3];
    const digits: string[] = [];
    for (let d = 0; d < 5; d += 1) {
      digits.unshift(alphabet[value % 85]);
      value = Math.floor(value / 85);
    }
    void padChar;
    out += chunk.length === 4 ? digits.join('') : digits.slice(0, chunk.length + 1).join('');
  }
  return out;
}
const ASCII85 = Array.from({ length: 85 }, (_, i) => String.fromCharCode(33 + i)).join('');
const B85 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+-;<=>?@^_`{|}~';
const a85 = (bytes: Uint8Array) => encode85(bytes, ASCII85, 'u');
const b85 = (bytes: Uint8Array) => encode85(bytes, B85, '~');

function xorBytes(bytes: Uint8Array, key: number): Uint8Array {
  return Uint8Array.from(bytes, (byte) => byte ^ key);
}
function xorString(text: string, key: number): string {
  return [...text].map((ch) => String.fromCharCode(ch.charCodeAt(0) ^ key)).join('');
}

function hideKeys<T extends object>(target: T, hidden: readonly PropertyKey[]): T {
  const hide = new Set<PropertyKey>(hidden);
  return new Proxy(target, {
    ownKeys: (t) => Reflect.ownKeys(t).filter((k) => !hide.has(k)),
  });
}

describe('mrqc r17 s4 — gzip/deflate/base85/XOR/ownKeys không lách guard/schema/strip', () => {
  it('lành tính mọi lớp mã hóa + proxy trung thực + []/0/null/false giữ nguyên', () => {
    const encodedBenign: string[] = [
      b64(gzipSync(BENIGN_JSON)),
      b64(deflateSync(BENIGN_JSON)),
      b64(deflateRawSync(BENIGN_JSON)),
      hex(gzipSync(BENIGN_JSON)),
      a85(utf8(BENIGN_JSON)),
      `<~${a85(utf8(BENIGN_JSON))}~>`,
      b85(utf8(BENIGN_JSON)),
      a85(gzipSync(BENIGN_JSON)),
      b64(xorBytes(utf8(BENIGN_JSON), 0x5a)),
      hex(xorBytes(utf8(BENIGN_JSON), 0x2f)),
      xorString(BENIGN_JSON, 0x5a),
      b64(utf8(b64(utf8(BENIGN_JSON)))),
    ];
    for (const data of encodedBenign) {
      expect(hasNonNullSecretField({ ...benign, data })).toBe(false);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', data }).success).toBe(true);
      const out = stripPayload({ ...benign, data }) as Record<string, unknown>;
      expect(out.data).toBe(data);
      expect(out.score).toBe(0);
      expect(out.flag).toBe(false);
      expect(out.empty).toEqual([]);
      expect(out.nothing).toBeNull();
    }
    // Bí mật null trong lớp nén/mã hóa không chặn oan ở guard.
    expect(
      hasNonNullSecretField({ data: b64(gzipSync('{"xm":"A","token":null}')) }),
    ).toBe(false);
    expect(
      hasNonNullSecretField({ data: a85(utf8('{"xm":"A","apiKey":null}')) }),
    ).toBe(false);
    // Byte gzip lành tính trong TypedArray giữ nguyên.
    const bytes = new Uint8Array(gzipSync(BENIGN_JSON));
    expect(hasNonNullSecretField({ data: bytes })).toBe(false);
    expect((stripPayload({ data: bytes }) as { data: unknown }).data).toBe(bytes);
    // Khóa chứa lành tính bị giấu khỏi ownKeys không chặn oan.
    const hiddenBenign = hideKeys(
      { xm: 'Nguyễn Văn A', data: { px: 0, flag: false, empty: [], nothing: null } },
      ['data'],
    );
    expect(hasNonNullSecretField({ meta: hiddenBenign })).toBe(false);
    expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', meta: hiddenBenign }).success).toBe(true);
  });

  it('gzip/zlib/raw-deflate chứa bí mật fail-closed, strip giải nén không còn bí mật', () => {
    const cases: Array<{ data: string; decode: (s: string) => string }> = [
      {
        data: b64(gzipSync(SECRET_JSON)),
        decode: (s) => gunzipSync(Buffer.from(s, 'base64')).toString('utf8'),
      },
      {
        data: b64(deflateSync(SECRET_JSON)),
        decode: (s) => inflateSync(Buffer.from(s, 'base64')).toString('utf8'),
      },
      {
        data: b64(deflateRawSync(SECRET_JSON)),
        decode: (s) => inflateRawSync(Buffer.from(s, 'base64')).toString('utf8'),
      },
      {
        data: hex(gzipSync(SECRET_JSON)),
        decode: (s) => gunzipSync(Buffer.from(s, 'hex')).toString('utf8'),
      },
      // Nén lồng trong chuỗi JSON + nén của JSON một-nháy.
      {
        data: JSON.stringify({ content: b64(gzipSync(SECRET_JSON)) }),
        decode: (s) =>
          gunzipSync(Buffer.from(JSON.parse(s).content, 'base64')).toString('utf8'),
      },
    ];
    for (const { data, decode } of cases) {
      expect(hasNonNullSecretField({ data })).toBe(true);
      expect(hasNonNullSecretField({ meta: { data } })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', data }).success).toBe(false);
      const out = stripPayload({ xm: 'A', data }) as { data: string | null };
      expect(out.data).not.toBeNull();
      const decoded = decode(out.data as string);
      expect(decoded).not.toContain('SECRETVAL');
      expect(decoded).not.toContain('token');
      expect(decoded).toContain('Nguyễn Văn A');
    }
    // Byte nén trực tiếp trong TypedArray/ArrayBuffer.
    for (const data of [
      new Uint8Array(gzipSync(SECRET_JSON)),
      new Uint8Array(deflateSync(SECRET_JSON)),
      gzipSync(SECRET_JSON).buffer.slice(
        gzipSync(SECRET_JSON).byteOffset,
        gzipSync(SECRET_JSON).byteOffset + gzipSync(SECRET_JSON).byteLength,
      ) as ArrayBuffer,
    ]) {
      expect(hasNonNullSecretField({ data })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', data }).success).toBe(false);
      expect((stripPayload({ data }) as { data: unknown }).data).toBeNull();
    }
    // Gzip hỏng/không giải được (magic đúng, thân rác) fail-closed.
    const corrupt = b64(Uint8Array.from([0x1f, 0x8b, 8, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
    expect(hasNonNullSecretField({ data: corrupt })).toBe(true);
    expect((stripPayload({ data: corrupt }) as { data: unknown }).data).toBeNull();
  });

  it('base85 Ascii85/b85 chứa bí mật fail-closed, strip mã hóa lại không còn bí mật', () => {
    const cases = [
      a85(utf8(SECRET_JSON)),
      `<~${a85(utf8(SECRET_JSON))}~>`,
      b85(utf8(SECRET_JSON)),
      a85(gzipSync(SECRET_JSON)),
      b85(gzipSync(SECRET_JSON)),
      b64(utf8(b64(utf8(SECRET_JSON)))),
      hex(utf8(b64(utf8(SECRET_JSON)))),
    ];
    for (const data of cases) {
      expect(hasNonNullSecretField({ data })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', data }).success).toBe(false);
      const out = stripPayload({ xm: 'A', data }) as { data: string | null };
      expect(out.data).not.toBeNull();
      expect(out.data).not.toBe(data);
      // Bản strip vẫn bị guard coi là lành tính (không còn bí mật).
      expect(hasNonNullSecretField({ data: out.data })).toBe(false);
    }
    // Tên khóa mã hóa base85/gzip-base64 cũng là khóa bí mật.
    for (const key of [a85(utf8('token')), b85(utf8('apiKey')), b64(gzipSync('token'))]) {
      const meta = { xm: 'A', [key]: 'SECRETVAL' };
      expect(hasNonNullSecretField({ meta })).toBe(true);
      expect(JSON.stringify(stripPayload({ meta }))).not.toContain('SECRETVAL');
    }
    const benignKey = { xm: 'A', [a85(utf8('author'))]: 'Tác giả' };
    expect(hasNonNullSecretField({ meta: benignKey })).toBe(false);
  });

  it('XOR 1 byte chứa bí mật fail-closed mọi dạng bọc', () => {
    const cases = [
      b64(xorBytes(utf8(SECRET_JSON), 0x5a)),
      hex(xorBytes(utf8(SECRET_JSON), 0x2f)),
      xorString(SECRET_JSON, 0x5a),
      xorString(SECRET_JSON, 0x01),
      b64(xorBytes(gzipSync(SECRET_JSON), 0x5a)),
      a85(xorBytes(utf8(SECRET_JSON), 0x5a)),
    ];
    for (const data of cases) {
      expect(hasNonNullSecretField({ data })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', data }).success).toBe(false);
      const out = stripPayload({ xm: 'A', data }) as { data: string | null };
      expect(out.data).not.toBeNull();
      expect(hasNonNullSecretField({ data: out.data })).toBe(false);
    }
    // Tên khóa XOR 1 byte cũng là khóa bí mật.
    const xorKey = { xm: 'A', [xorString('token', 0x5a)]: 'SECRETVAL' };
    expect(hasNonNullSecretField({ meta: xorKey })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: xorKey }))).not.toContain('SECRETVAL');
  });

  it('ownKeys giấu khóa chứa tên lành tính / credential biến thể fail-closed', () => {
    const containers = ['data', 'meta', 'payload', 'config', 'auth', 'extra', 'state', 'vault'];
    for (const key of containers) {
      const meta = hideKeys({ xm: 'A', [key]: { token: 'SECRETVAL' } }, [key]);
      expect(hasNonNullSecretField({ meta })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', meta }).success).toBe(false);
      expect(() => snapshotPayloadValue({ meta })).toThrow();
      expect(JSON.stringify(stripPayload({ meta }))).not.toContain('SECRETVAL');
    }
    const variants = [
      'myToken', 'tokenValue', 'xApiKey', 'userSecret', 'refreshTokenValue',
      'apiToken', 'access_token_value', 'client_secret_value', 'session_key',
      'bearerToken', 'jwtToken', 'private_key', 'auth_token', 'appSecret',
    ];
    for (const key of variants) {
      const meta = hideKeys({ xm: 'A', [key]: 'SECRETVAL' }, [key]);
      expect(hasNonNullSecretField({ meta })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', meta }).success).toBe(false);
      expect(() => snapshotPayloadValue({ meta })).toThrow();
      expect(JSON.stringify(stripPayload({ meta }))).not.toContain('SECRETVAL');
    }
    // Khóa chứa ảo: ownKeys/descriptor/has đều giấu, chỉ get lộ.
    const virtual = new Proxy({ xm: 'A' } as Record<string, unknown>, {
      get: (t, k, r) => (k === 'data' ? { apiKey: 'SECRETVAL' } : Reflect.get(t, k, r)),
      has: (t, k) => (k === 'data' ? false : Reflect.has(t, k)),
      getOwnPropertyDescriptor: (t, k) =>
        k === 'data' ? undefined : Reflect.getOwnPropertyDescriptor(t, k),
    });
    expect(hasNonNullSecretField({ meta: virtual })).toBe(true);
    expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', meta: virtual }).success).toBe(false);
    expect(() => snapshotPayloadValue({ meta: virtual })).toThrow();
  });

  it('ownKeys lật sau vài lượt liệt kê đầu vẫn bị đối chiếu bắt', () => {
    let enumerations = 0;
    const flipping = new Proxy(
      { xm: 'A', zzData: { token: 'SECRETVAL' } } as Record<string, unknown>,
      {
        ownKeys: (t) => {
          enumerations += 1;
          return enumerations <= 3
            ? Reflect.ownKeys(t).filter((k) => k !== 'zzData')
            : Reflect.ownKeys(t);
        },
      },
    );
    expect(hasNonNullSecretField({ meta: flipping })).toBe(true);

    // Getter đếm lần đọc: credential ảo chỉ lộ từ lần get thứ hai.
    let reads = 0;
    const countingGet = new Proxy({ xm: 'A' } as Record<string, unknown>, {
      get: (t, k, r) => {
        if (k === 'token') {
          reads += 1;
          return reads >= 2 ? 'SECRETVAL' : null;
        }
        return Reflect.get(t, k, r);
      },
      getOwnPropertyDescriptor: (t, k) =>
        k === 'token' ? undefined : Reflect.getOwnPropertyDescriptor(t, k),
    });
    expect(hasNonNullSecretField({ meta: countingGet })).toBe(true);
  });
});
