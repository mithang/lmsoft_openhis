import {
  deflateRawSync,
  deflateSync,
  gunzipSync,
  gzipSync,
  inflateRawSync,
  inflateSync,
} from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { QcItemSchema } from '@/lib/mrqc-api';
import { hasNonNullSecretField } from '@/lib/secret-guard';
import { snapshotPayloadValue, stripPayload } from '@/lib/strip-payload';

/**
 * mrqc vòng 20 S4 — residual vòng 17: gzip nhiều member/nối đuôi
 * (member đầu lành tính, member sau chứa bí mật; đuôi plain/garbage;
 * tên file/comment trong header gzip chứa JSON bí mật), base85 biến
 * thể Z85, hex ngắn của JSON lỏng, XOR khóa lặp nhiều byte (2–11
 * byte, kể cả XOR trên gzip khóa 2–3 byte), Proxy ownKeys giấu khóa
 * chứa/credential biến thể ngoài probe vòng 17 (_data/rawData/
 * innerData/currentToken/tokenString/matKhau/_token/tokens...),
 * ownKeys lật sau nhiều lượt liệt kê, get đếm lần đọc lộ ở lần ba,
 * container ảo chỉ `has` nói có. Nay fail-closed mọi cửa
 * guard/schema/snapshot/strip.
 * KHÔNG phá lành tính: multi-member toàn lành tính, gzip tên file
 * lành tính + đệm 0 ở đuôi, Z85/XOR-khóa-lặp chứa JSON lành tính
 * (token:null, []/0/null/false, tiếng Việt), khóa chứa biến thể bị
 * giấu chứa dữ liệu lành tính đều giữ nguyên văn. Residual: XOR
 * khóa lặp dài hơn mẫu credential biết trước (>11 byte với password,
 * >16 với authorization), khóa giấu tên tùy ý ngoài probe, trap lật
 * sau mọi lượt đối chiếu (snapshot/strip vẫn chốt bản sao).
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
const concat = (...parts: Uint8Array[]) =>
  Uint8Array.from(parts.flatMap((part) => [...part]));

function encode85(bytes: Uint8Array, alphabet: string): string {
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
    out += chunk.length === 4 ? digits.join('') : digits.slice(0, chunk.length + 1).join('');
  }
  return out;
}
const Z85 =
  '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.-:+=^!/*?&<>()[]{}@%$#';
const z85 = (bytes: Uint8Array) => encode85(bytes, Z85);

function xorMultiBytes(bytes: Uint8Array, key: readonly number[]): Uint8Array {
  return Uint8Array.from(bytes, (byte, i) => byte ^ key[i % key.length]);
}
function xorMultiString(text: string, key: readonly number[]): string {
  return [...text]
    .map((ch, i) => String.fromCharCode(ch.charCodeAt(0) ^ key[i % key.length]))
    .join('');
}

/** Gzip có FNAME/FCOMMENT: chèn trường header sau 10 byte đầu. */
function gzipWithHeaderField(
  content: string,
  field: 'name' | 'comment',
  value: string,
): Uint8Array {
  const base = gzipSync(content);
  const flag = field === 'name' ? 0x08 : 0x10;
  const header = Uint8Array.from(base.slice(0, 10));
  header[3] |= flag;
  return concat(header, utf8(value), Uint8Array.from([0]), base.slice(10));
}

function hideKeys<T extends object>(target: T, hidden: readonly PropertyKey[]): T {
  const hide = new Set<PropertyKey>(hidden);
  return new Proxy(target, {
    ownKeys: (t) => Reflect.ownKeys(t).filter((k) => !hide.has(k)),
  });
}

describe('mrqc r20 s4 — gzip nối đuôi/Z85/XOR khóa lặp/ownKeys biến thể không lách', () => {
  it('lành tính mọi lớp + []/0/null/false giữ nguyên văn', () => {
    const encodedBenign: string[] = [
      b64(concat(gzipSync(BENIGN_JSON), gzipSync('{"px":0,"empty":[]}'))),
      b64(concat(gzipSync(BENIGN_JSON), new Uint8Array(8))),
      b64(gzipWithHeaderField(BENIGN_JSON, 'name', 'bao-cao.json')),
      b64(concat(deflateSync(BENIGN_JSON), deflateSync('{"flag":false}'))),
      z85(utf8(BENIGN_JSON)),
      b64(xorMultiBytes(utf8(BENIGN_JSON), [0x13, 0x37, 0x42])),
      xorMultiString(BENIGN_JSON, [0x5a, 0x11, 0x7f]),
      hex(utf8('{"xm":"A"}')),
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
    // Bí mật null trong XOR khóa lặp không chặn oan ở guard.
    expect(
      hasNonNullSecretField({
        data: hex(xorMultiBytes(utf8('{"xm":"A","token":null,"px":0}'), [1, 2, 3, 4, 5])),
      }),
    ).toBe(false);
    // Khóa chứa biến thể bị giấu chứa lành tính không chặn oan.
    for (const key of ['_data', 'rawData', 'innerData', 'myData', 'data2', '__meta', '$payload', 'nested', 'children', 'wrapper']) {
      const meta = hideKeys(
        { xm: 'Nguyễn Văn A', [key]: { px: 0, flag: false, empty: [], nothing: null } },
        [key],
      );
      expect(hasNonNullSecretField({ meta })).toBe(false);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', meta }).success).toBe(true);
    }
  });

  it('gzip/zlib/deflate nối đuôi chứa bí mật fail-closed, strip không còn bí mật', () => {
    const cases: Array<{ data: string; decode: (s: string) => string }> = [
      {
        data: b64(concat(gzipSync(BENIGN_JSON), gzipSync(SECRET_JSON))),
        decode: (s) => gunzipSync(Buffer.from(s, 'base64')).toString('utf8'),
      },
      {
        data: b64(concat(gzipSync(SECRET_JSON), gzipSync(BENIGN_JSON))),
        decode: (s) => gunzipSync(Buffer.from(s, 'base64')).toString('utf8'),
      },
      {
        data: hex(concat(gzipSync(BENIGN_JSON), gzipSync(SECRET_JSON))),
        decode: (s) => gunzipSync(Buffer.from(s, 'hex')).toString('utf8'),
      },
      {
        data: b64(concat(deflateSync(BENIGN_JSON), deflateSync(SECRET_JSON))),
        decode: (s) => inflateSync(Buffer.from(s, 'base64')).toString('utf8'),
      },
      {
        data: b64(concat(deflateRawSync(BENIGN_JSON), deflateRawSync(SECRET_JSON))),
        decode: (s) => inflateRawSync(Buffer.from(s, 'base64')).toString('utf8'),
      },
      {
        data: b64(concat(gzipSync(BENIGN_JSON), utf8(SECRET_JSON))),
        decode: (s) => gunzipSync(Buffer.from(s, 'base64')).toString('utf8'),
      },
      {
        data: b64(gzipWithHeaderField(BENIGN_JSON, 'name', SECRET_JSON)),
        decode: (s) => gunzipSync(Buffer.from(s, 'base64')).toString('utf8'),
      },
      {
        data: b64(gzipWithHeaderField(BENIGN_JSON, 'comment', SECRET_JSON)),
        decode: (s) => gunzipSync(Buffer.from(s, 'base64')).toString('utf8'),
      },
    ];
    for (const { data, decode } of cases) {
      expect(hasNonNullSecretField({ data })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', data }).success).toBe(false);
      const out = stripPayload({ xm: 'A', data }) as { data: string | null };
      expect(out.data).not.toBeNull();
      const decoded = decode(out.data as string);
      expect(decoded).not.toContain('SECRETVAL');
      expect(decoded).not.toContain('token');
      expect(decoded).toContain('Nguyễn Văn A');
    }
    // Đuôi rác không giải được sau gzip lành tính: fail-closed.
    const garbageTail = b64(concat(gzipSync(BENIGN_JSON), utf8('ZZZZ-not-a-stream')));
    expect(hasNonNullSecretField({ data: garbageTail })).toBe(true);
    expect((stripPayload({ data: garbageTail }) as { data: unknown }).data).toBeNull();
    // Byte multi-member trực tiếp trong TypedArray.
    const bytes = concat(gzipSync(BENIGN_JSON), gzipSync(SECRET_JSON));
    expect(hasNonNullSecretField({ data: bytes })).toBe(true);
    expect((stripPayload({ data: bytes }) as { data: unknown }).data).toBeNull();
  });

  it('Z85 + hex ngắn chứa bí mật fail-closed, strip mã hóa lại không còn bí mật', () => {
    for (const data of [z85(utf8(SECRET_JSON)), z85(gzipSync(SECRET_JSON))]) {
      expect(hasNonNullSecretField({ data })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', data }).success).toBe(false);
      const out = stripPayload({ xm: 'A', data }) as { data: string | null };
      expect(out.data).not.toBeNull();
      expect(out.data).not.toBe(data);
      expect(hasNonNullSecretField({ data: out.data })).toBe(false);
    }
    for (const data of [hex(utf8('{"pwd":1}')), hex(utf8('{pwd:"SECRETVAL"}'))]) {
      expect(hasNonNullSecretField({ data })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', data }).success).toBe(false);
      const out = stripPayload({ xm: 'A', data }) as { data: string | null };
      expect(out.data).not.toBeNull();
      expect(Buffer.from(out.data as string, 'hex').toString('utf8')).not.toContain('SECRETVAL');
      expect(hasNonNullSecretField({ data: out.data })).toBe(false);
    }
  });

  it('XOR khóa lặp nhiều byte chứa bí mật fail-closed mọi dạng bọc', () => {
    const key3 = [0x13, 0x37, 0x42];
    const cases: Array<{ data: string; decode: (s: string) => string }> = [
      {
        data: b64(xorMultiBytes(utf8(SECRET_JSON), [0x6b, 0x37])),
        decode: (s) =>
          Buffer.from(xorMultiBytes(Buffer.from(s, 'base64'), [0x6b, 0x37])).toString('utf8'),
      },
      {
        data: b64(xorMultiBytes(utf8(SECRET_JSON), key3)),
        decode: (s) =>
          Buffer.from(xorMultiBytes(Buffer.from(s, 'base64'), key3)).toString('utf8'),
      },
      {
        data: hex(xorMultiBytes(utf8(SECRET_JSON), [1, 2, 3, 4, 5])),
        decode: (s) =>
          Buffer.from(xorMultiBytes(Buffer.from(s, 'hex'), [1, 2, 3, 4, 5])).toString('utf8'),
      },
      {
        data: b64(xorMultiBytes(utf8(SECRET_JSON), [0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77, 0x08])),
        decode: (s) =>
          Buffer.from(
            xorMultiBytes(Buffer.from(s, 'base64'), [0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77, 0x08]),
          ).toString('utf8'),
      },
      {
        data: xorMultiString(SECRET_JSON, [0x5a, 0x11, 0x7f]),
        decode: (s) => xorMultiString(s, [0x5a, 0x11, 0x7f]),
      },
      {
        data: b64(xorMultiBytes(gzipSync(SECRET_JSON), [0x5a, 0x11])),
        decode: (s) =>
          gunzipSync(Buffer.from(xorMultiBytes(Buffer.from(s, 'base64'), [0x5a, 0x11]))).toString('utf8'),
      },
      {
        data: b64(xorMultiBytes(gzipSync(SECRET_JSON), key3)),
        decode: (s) =>
          gunzipSync(Buffer.from(xorMultiBytes(Buffer.from(s, 'base64'), key3))).toString('utf8'),
      },
    ];
    for (const { data, decode } of cases) {
      expect(hasNonNullSecretField({ data })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', data }).success).toBe(false);
      const out = stripPayload({ xm: 'A', data }) as { data: string | null };
      expect(out.data).not.toBeNull();
      const decoded = decode(out.data as string);
      expect(decoded).not.toContain('SECRETVAL');
      expect(decoded).not.toContain('token');
      expect(decoded).toContain('Nguyễn Văn A');
    }
    // Khóa lặp 11 byte với mẫu credential dài hơn (password).
    const passwordJson = '{"password":"SECRETVAL","xm":"Nguyễn Văn A"}';
    const key11 = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5];
    const data11 = b64(xorMultiBytes(utf8(passwordJson), key11));
    expect(hasNonNullSecretField({ data: data11 })).toBe(true);
    const out11 = stripPayload({ data: data11 }) as { data: string };
    const decoded11 = Buffer.from(
      xorMultiBytes(Buffer.from(out11.data, 'base64'), key11),
    ).toString('utf8');
    expect(decoded11).not.toContain('SECRETVAL');
    expect(decoded11).toContain('Nguyễn Văn A');
    // Byte XOR khóa lặp trực tiếp trong TypedArray.
    const bytes = xorMultiBytes(utf8(SECRET_JSON), key3);
    expect(hasNonNullSecretField({ data: bytes })).toBe(true);
    expect((stripPayload({ data: bytes }) as { data: unknown }).data).toBeNull();
  });

  it('ownKeys giấu khóa chứa/credential biến thể ngoài probe cũ fail-closed', () => {
    const containers = [
      '_data', 'rawData', 'innerData', 'myData', 'data2', '__meta',
      '$payload', 'nested', 'children', 'wrapper', 'obj', 'root',
    ];
    for (const key of containers) {
      const meta = hideKeys({ xm: 'A', [key]: { token: 'SECRETVAL' } }, [key]);
      expect(hasNonNullSecretField({ meta })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', meta }).success).toBe(false);
      expect(() => snapshotPayloadValue({ meta })).toThrow();
      expect(JSON.stringify(stripPayload({ meta }))).not.toContain('SECRETVAL');
    }
    const credentials = [
      'currentToken', 'theToken', 'tokenString', 'tokenHash',
      'userAccessToken', 'appClientSecret', 'matKhau', 'mat_khau',
      '_token', '__token', '$token', 'tokens', 'passwords', 'token2',
    ];
    for (const key of credentials) {
      const meta = hideKeys({ xm: 'A', [key]: 'SECRETVAL' }, [key]);
      expect(hasNonNullSecretField({ meta })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'A', meta }).success).toBe(false);
      expect(() => snapshotPayloadValue({ meta })).toThrow();
      expect(JSON.stringify(stripPayload({ meta }))).not.toContain('SECRETVAL');
    }
    // Container ảo chỉ `has` nói có, get/descriptor đều giấu.
    const virtual = new Proxy({ xm: 'A' } as Record<string, unknown>, {
      has: (t, k) => (k === 'data' ? true : Reflect.has(t, k)),
    });
    expect(hasNonNullSecretField({ meta: virtual })).toBe(true);
  });

  it('ownKeys lật sau nhiều lượt / get đếm lần đọc lộ ở lần ba vẫn bị bắt', () => {
    let enumerations = 0;
    const flipping = new Proxy(
      { xm: 'A', zzData: { token: 'SECRETVAL' } } as Record<string, unknown>,
      {
        ownKeys: (t) => {
          enumerations += 1;
          return enumerations <= 10
            ? Reflect.ownKeys(t).filter((k) => k !== 'zzData')
            : Reflect.ownKeys(t);
        },
      },
    );
    expect(hasNonNullSecretField({ meta: flipping })).toBe(true);

    let reads = 0;
    const countingGet = new Proxy({ xm: 'A' } as Record<string, unknown>, {
      get: (t, k, r) => {
        if (k === 'token') {
          reads += 1;
          return reads >= 3 ? 'SECRETVAL' : null;
        }
        return Reflect.get(t, k, r);
      },
      getOwnPropertyDescriptor: (t, k) =>
        k === 'token' ? undefined : Reflect.getOwnPropertyDescriptor(t, k),
    });
    expect(hasNonNullSecretField({ meta: countingGet })).toBe(true);
  });
});
