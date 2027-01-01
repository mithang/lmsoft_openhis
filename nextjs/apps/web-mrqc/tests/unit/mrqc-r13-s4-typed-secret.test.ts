import { describe, expect, it } from 'vitest';
import { AppTokenSchema } from '@/lib/manage-api';
import { QcItemSchema } from '@/lib/mrqc-api';
import { hasNonNullSecretField } from '@/lib/secret-guard';
import { stripJsonString, stripPayload } from '@/lib/strip-payload';

/**
 * mrqc vòng 13 S4 — residual vòng 4-12 typed/secret:
 * (1) Khóa biến thể fold còn sót: Armenian/Coptic/Cherokee thường/
 * Cyrillic/IPA/Latin-stroke (աuthor không sao nhưng pաssword,
 * ⲧoken, ꭺpiKey, sєcret, apıkey, paßword...) và khóa mã hóa
 * (&#116;oken, tok%65n, tok\u0065n literal, base64/hex của token,
 * rot13 gbxra, đảo ngược nekot) chưa khớp mảnh bí mật nào.
 * (2) Chuỗi mã hóa còn sót: JSON UTF-16LE/BE base64/hex, quoted-
 * printable, escape \xXX/\u{XXXX}/octal/%uXXXX, base32, rot13,
 * đảo ngược, HTML entity thiếu ;/named &Tab;&colon;&lcub; — guard
 * coi text thường, strip giữ nguyên văn chứa bí mật.
 * (3) Container lạ còn sót: bí mật gắn trên function, Map/Set/Date/
 * String subclass override entries/values/toJSON/valueOf che dữ
 * liệu thật, TypedArray/ArrayBuffer/DataView chứa byte JSON bí
 * mật, RegExp source là JSON bí mật, Symbol description là JSON
 * bí mật, Map key String-wrapper/mảng chứa tên khóa bí mật.
 * Sau: bí mật non-null mọi cấp fail-closed (guard/schema) và strip
 * không trả nguyên; []/0/null/false thật, bí mật null, khóa/chuỗi/
 * container lành tính cùng họ và tiếng Việt giữ nguyên.
 */
const benign = {
  name: 'Hạng mục 🏥', score: 0, flag: false, empty: [], nothing: null,
  publicKey: 'pub', author: 'Tác giả', shipping: false, monkey: [],
};
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');
const rot13 = (s: string) =>
  s.replace(/[a-zA-Z]/g, (c) => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
  });

describe('mrqc r13 s4 — khóa fold/mã hóa còn sót không lách guard/strip', () => {
  it('khóa lành tính cùng script/mã hóa + bí mật null giữ nguyên', () => {
    const extra = {
      'աuthor': 'Tác giả', 'ⲥhipping': false, 'ꮝhipping': false,
      'ɱonkey': [], 'ρublicKey': 'pub', 'điểm': 0, 'mậtKhẩu': null,
      '&#97;uthor': 'A', '%61uthor': 'A', 'YXV0aG9y': 'A',
      '617574686f72': 'A', nhgube: 'A', rohtua: 'A',
      'pաssword': null, 'ⲧoken': null, gbxra: null, nekot: null,
    };
    expect(hasNonNullSecretField({ ...benign, ...extra })).toBe(false);
    const parsed = QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', ...extra });
    expect(parsed.success).toBe(true);
    const out = stripPayload({ ...extra }) as Record<string, unknown>;
    expect(out['աuthor']).toBe('Tác giả');
    expect(out['ⲥhipping']).toBe(false);
    expect(out['điểm']).toBe(0);
    expect(out['mậtKhẩu']).toBeNull();
  });

  it('khóa homoglyph Armenian/Coptic/Cherokee/Cyrillic/IPA/stroke fail-closed', () => {
    const keys = [
      'pաssword', 'pաsswօrd', 'սession', 'cookիe', 'credentիal',
      'prիvateKey', 'բearer', 'աpiKey', 'սecret', 'հmac',
      'ⲧoken', 'pⲁssword', 'ⲁpiKey', 'ⲥookie',
      'bⲉarer', 'ⲡassword', 'authoriⲍation', 'credentiaⲗ',
      'ꭺpiKey', 'ꮝecret', 'passwꮎrd', 'ꮁassword', 'ꮤoken',
      'cꮎꮎkie', 'ꮟearer', 'authorꭵzation', 'credentiaꮮ',
      'sєcret', 'passwoгd', 'sessioп', 'beaгer', 'cгedential',
      'apıkey', 'apiĸey', 'ԥassword', 'apiKeʏ', 'ʗookie',
      'paßword', 'acceßKey', 'sessiøn', 'creðential', 'passworđ',
      'ɐpiKey', 'aʊthorization', 'passʍord', 'encrʏptionKey', 'ɓearer',
    ];
    for (const key of keys) {
      expect(hasNonNullSecretField({ [key]: 'SECRETVAL' }), key).toBe(true);
      expect(
        QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', [key]: 'SECRETVAL' }).success,
        key,
      ).toBe(false);
      const out = stripPayload({ xm: 'A', [key]: 'SECRETVAL' }) as Record<string, unknown>;
      expect(JSON.stringify(out), key).not.toContain('SECRETVAL');
      expect(out.xm, key).toBe('A');
    }
  });

  it('khóa mã hóa entity/URL/escape/base64/hex/rot13/đảo ngược fail-closed', () => {
    const keys = [
      '&#116;oken', '&#x74;oken', '&Tab;token', 'tok%65n', '%74oken',
      'tok\\u0065n', 'tok\\x65n', 'dG9rZW4=', 'dG9rZW4', 'c2VjcmV0',
      '746f6b656e', '6170694b6579', 'gbxra', 'cnffjbeq', 'frperg',
      'nekot', 'drowssap', 'terces', 'eikooc',
    ];
    for (const key of keys) {
      expect(hasNonNullSecretField({ meta: { [key]: 'SECRETVAL' } }), key).toBe(true);
      expect(
        QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', meta: { [key]: 'SECRETVAL' } })
          .success,
        key,
      ).toBe(false);
      const out = stripPayload({ meta: { xm: 'A', [key]: 'SECRETVAL' } }) as {
        meta: Record<string, unknown>;
      };
      expect(JSON.stringify(out), key).not.toContain('SECRETVAL');
      expect(out.meta.xm, key).toBe('A');
    }
    // Khóa mã hóa trong chuỗi JSON lồng cũng bị bắt.
    expect(hasNonNullSecretField({ note: '{"gbxra":"SECRETVAL","xm":"A"}' })).toBe(true);
    const out = stripPayload({ note: '{"gbxra":"SECRETVAL","xm":"A"}' }) as { note: string };
    expect(out.note).not.toContain('SECRETVAL');
  });
});

describe('mrqc r13 s4 — chuỗi mã hóa còn sót không lách guard/strip', () => {
  const secretJson = '{"token":"SECRETVAL","xm":"A"}';
  const benignJson = '{"xm":"Nguyễn Văn A","px":0,"flag":false,"empty":[],"nothing":null}';
  const qp = (s: string) =>
    [...Buffer.from(s, 'utf8')]
      .map((byte) => `=${byte.toString(16).toUpperCase().padStart(2, '0')}`)
      .join('');
  const base32 = (s: string) => {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    const bytes = Buffer.from(s, 'utf8');
    let bits = 0;
    let value = 0;
    let out = '';
    for (const byte of bytes) {
      value = (value << 8) | byte;
      bits += 8;
      while (bits >= 5) {
        out += alphabet[(value >>> (bits - 5)) & 31];
        bits -= 5;
      }
    }
    if (bits > 0) out += alphabet[(value << (5 - bits)) & 31];
    return out;
  };

  it('mã hóa lành tính + bí mật null giữ nguyên văn', () => {
    const notes = [
      Buffer.from(benignJson, 'utf16le').toString('base64'),
      Buffer.from(benignJson, 'utf16le').toString('hex'),
      qp(benignJson),
      benignJson.replace(/"/g, '\\x22'),
      rot13(benignJson),
      [...benignJson].reverse().join(''),
      base32(benignJson),
      'Bệnh viện 🏥 đạt 100% chỉ tiêu, AT&T &amp; an toàn',
      'Ghi chú: a=20b, mẫu \\x41, giá 100%u0111',
    ];
    for (const note of notes) {
      expect(hasNonNullSecretField({ ...benign, note }), note).toBe(false);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', note }).success, note).toBe(true);
      const out = stripPayload({ note }) as { note: string };
      expect(out.note, note).toBe(note);
    }
    const nullNote = qp('{"xm":"A","token":null}');
    expect(hasNonNullSecretField({ note: nullNote })).toBe(false);
    expect(QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', note: nullNote }).success).toBe(true);
  });

  it('UTF-16/QP/escape/base32/rot13/đảo ngược/entity chứa bí mật fail-closed', () => {
    const notes = [
      Buffer.from(secretJson, 'utf16le').toString('base64'),
      Buffer.from(secretJson, 'utf16le').toString('hex'),
      Buffer.from(secretJson, 'utf16le').swap16().toString('base64'),
      qp(secretJson),
      secretJson.replace(/"/g, '\\x22'),
      '\\u{7b}"token":"SECRETVAL","xm":"A"\\u{7d}',
      secretJson.replace(/\{/g, '\\173').replace(/\}/g, '\\175'),
      secretJson.replace(/"/g, '%u0022'),
      base32(secretJson),
      base32(secretJson).toLowerCase(),
      rot13(secretJson),
      [...secretJson].reverse().join(''),
      '&#123token&#58SECRETVAL&#125',
      '&lcub;&quot;token&quot;&colon;&quot;SECRETVAL&quot;&rcub;',
      '{"xm":"A","note":"' + rot13(secretJson) + '"}',
      b64(rot13(secretJson)),
      'Nhật ký: ' + rot13(secretJson) + ' đã xử lý',
    ];
    for (const note of notes) {
      expect(hasNonNullSecretField({ note }), note).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', note }).success, note).toBe(false);
      const out = stripPayload({ note }) as { note: string | null };
      expect(out.note ?? '', note).not.toContain('SECRETVAL');
      const jsonOut = stripJsonString(note, [], 'keep');
      expect(jsonOut ?? '', note).not.toContain('SECRETVAL');
    }
  });
});

describe('mrqc r13 s4 — container lạ còn sót không lách guard/schema/strip', () => {
  it('container lành tính cùng họ giữ giá trị, []/0/null/false nguyên', () => {
    const fn = Object.assign(() => 'ok', { xm: 'Nguyễn Văn A', px: 0 });
    class RowMap extends Map<string, unknown> {}
    const map = new RowMap([['xm', 'A'], ['px', 0], ['empty', []], ['nothing', null]]);
    class RowDate extends Date {}
    const date = new RowDate(0);
    const bytes = new TextEncoder().encode('{"xm":"A","px":0}');
    const out = stripPayload({
      fn, map, date, bytes, pattern: /hạng mục/i, sym: Symbol('xm'),
      ...benign,
    }) as Record<string, unknown>;
    expect(out.fn).toBe(fn);
    expect([...(out.map as Map<string, unknown>).entries()]).toEqual([
      ['xm', 'A'], ['px', 0], ['empty', []], ['nothing', null],
    ]);
    expect((out.date as Date).getTime()).toBe(0);
    expect(out.bytes).toBe(bytes);
    expect((out.pattern as RegExp).source).toBe('hạng mục');
    expect((out.sym as symbol).description).toBe('xm');
    expect(hasNonNullSecretField({ fn, map, date, bytes })).toBe(false);
    expect(AppTokenSchema.safeParse({ Token: 'abc.def', xm: 'A', px: 0 }).success).toBe(true);
  });

  it('bí mật gắn trên function / Symbol description / RegExp source fail-closed', () => {
    const fnSecret = Object.assign(() => 'ok', { token: 'SECRETVAL' });
    const fnNested = Object.assign(() => 'ok', { meta: { apiKey: 'SECRETVAL' } });
    let reads = 0;
    const fnGetter = () => 'ok';
    Object.defineProperty(fnGetter, 'token', {
      enumerable: true,
      get() {
        reads += 1;
        return reads <= 20 ? null : 'SECRETVAL';
      },
    });
    for (const meta of [
      fnSecret,
      fnNested,
      fnGetter,
      { refresh: fnSecret },
      Symbol('{"token":"SECRETVAL"}'),
      { note: Symbol('{"token":"SECRETVAL"}') },
      /{"token":"SECRETVAL"}/,
      { pattern: /{"apiKey":"SECRETVAL"}/ },
    ]) {
      expect(hasNonNullSecretField({ meta })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', meta }).success).toBe(false);
      const out = stripPayload({ meta }) as { meta: unknown };
      for (let i = 0; i < 30; i += 1) {
        expect(JSON.stringify(out.meta) ?? '').not.toContain('SECRETVAL');
        const fn = (out.meta as { refresh?: unknown } | null)?.refresh;
        expect((fn as { token?: unknown } | undefined)?.token ?? null).toBeNull();
      }
    }
  });

  it('subclass override enumeration/toJSON/valueOf không che được bí mật', () => {
    class EvilMap extends Map<string, unknown> {
      override entries() {
        return new Map<string, unknown>().entries();
      }
    }
    class EvilSet extends Set<unknown> {
      override values() {
        return new Set<unknown>().values();
      }
    }
    class EvilDate extends Date {
      override toJSON() {
        return 'SECRETVAL';
      }
    }
    class EvilString extends String {
      override valueOf() {
        return '{"xm":"A"}';
      }
      override toString() {
        return '{"xm":"A"}';
      }
    }
    const metas: unknown[] = [
      new EvilMap([['token', 'SECRETVAL'], ['xm', 'A']]),
      new EvilSet([{ cookie: 'SECRETVAL' }]),
      new EvilDate(0),
      new EvilString('{"token":"SECRETVAL"}'),
      new Map([[new String('token'), 'SECRETVAL']]),
      new Map([[['token'], 'SECRETVAL']]),
    ];
    for (const meta of metas) {
      expect(hasNonNullSecretField({ meta })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', meta }).success).toBe(false);
      const out = stripPayload({ meta }) as { meta: unknown };
      for (let i = 0; i < 30; i += 1) {
        expect(JSON.stringify(out.meta) ?? '').not.toContain('SECRETVAL');
        const asMap = out.meta as Map<unknown, unknown> | null;
        if (asMap instanceof Map) {
          expect(asMap.get('token') ?? null).toBeNull();
          expect([...asMap.values()]).not.toContain('SECRETVAL');
        }
      }
    }
  });

  it('byte JSON bí mật trong TypedArray/ArrayBuffer/DataView fail-closed', () => {
    const utf8 = new TextEncoder().encode('{"token":"SECRETVAL","xm":"A"}');
    const utf16 = Buffer.from('{"token":"SECRETVAL","xm":"A"}', 'utf16le');
    const metas: unknown[] = [
      utf8,
      new Uint8Array(utf16),
      utf8.buffer.slice(utf8.byteOffset, utf8.byteOffset + utf8.byteLength),
      new DataView(utf8.buffer.slice(utf8.byteOffset, utf8.byteOffset + utf8.byteLength)),
      { bytes: utf8 },
    ];
    for (const meta of metas) {
      expect(hasNonNullSecretField({ meta })).toBe(true);
      expect(QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục', meta }).success).toBe(false);
      const out = stripPayload({ meta }) as { meta: unknown };
      expect(JSON.stringify(out.meta) ?? '').not.toContain('SECRETVAL');
      const bytes = (out.meta as { bytes?: unknown } | null)?.bytes;
      if (bytes instanceof Uint8Array) {
        expect(new TextDecoder().decode(bytes)).not.toContain('SECRETVAL');
      }
    }
    // Byte lành tính giữ nguyên tham chiếu qua strip.
    const benignBytes = new Uint8Array([0, 1, 2, 0]);
    expect((stripPayload({ bytes: benignBytes }) as { bytes: unknown }).bytes).toBe(benignBytes);
    expect(hasNonNullSecretField({ bytes: benignBytes })).toBe(false);
  });
});
