import { describe, expect, it } from 'vitest';
import { AppTokenSchema } from '@/lib/manage-api';
import { QcItemSchema } from '@/lib/mrqc-api';
import {
  hasNonNullSecretField,
  stripPayload,
} from '@/lib/strip-payload';
import {
  normalizeGrid,
  normalizeRole,
  normalizeSysLog,
} from '@/lib/sso-admin';
import { SysUserPageDataSchema } from '@/lib/users';

/**
 * mrqc vòng 56 S4 — khóa Fernet trần (Python cryptography:
 * 32 byte khóa đối xứng mã hóa urlsafe-base64 thành đúng 44
 * ký tự kết thúc '=') nằm dưới khóa lành tính/giữa văn xuôi
 * từng lọt nguyên vẹn vì token Fernet vòng 54 chỉ chặn thân
 * mã hóa gAAAAA..., còn chính khóa giải mã mọi token thì
 * không kèm tên credential và mơ hồ base64 thường nên được
 * ghi residual. Dịch vụ tích hợp HIS dùng Fernet dán khóa
 * vào ghi chú/nhật ký là lộ khóa giải mã toàn bộ dữ liệu đã
 * mã hóa bằng nó. Nay fail-closed mọi cửa (guard/strip/
 * schema, JSON trùng khóa/base64/một-nháy, YAML block/query/
 * XML, Map/prototype/function, Proxy giấu note) theo đúng
 * hình 43 ký tự urlsafe + '=' đứng độc lập + vật liệu nhị
 * phân thật (không placeholder/toàn 0/một byte lặp/thưa,
 * không phải base64 của văn bản in được/UTF-8); strip thay
 * toàn khóa, giữ văn còn lại. Nhắc tên Fernet, placeholder
 * x lặp/EXAMPLE/toàn 0/chu kỳ, base64 chuẩn chứa '+'/'/'
 * (ngoài bảng urlsafe), 43 ký tự không đệm, hex 64, GUID/
 * CCCD/mã bệnh nhân, GetAppToken Token JWT, lưới người dùng
 * limit=100, nhật ký lành tính và []/0/null/false giữ
 * nguyên. Fixture sinh tại chỗ từ byte tổng hợp, không
 * commit khóa dạng thật. Residual: mnemonic BIP39,
 * authority user:pass@host thiếu scheme, khóa Fernet nhóm
 * khoảng trắng/xuống dòng giữa chừng là họ khác, chưa đóng.
 */
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');

function expectBlocked(payload: unknown, fragment: string) {
  expect(hasNonNullSecretField(payload), JSON.stringify(payload)).toBe(true);
  const out = stripPayload(payload);
  expect(JSON.stringify(out), JSON.stringify(payload)).not.toContain(fragment);
  expect(hasNonNullSecretField(out)).toBe(false);
  return out;
}

function expectBenign(payload: unknown) {
  expect(hasNonNullSecretField(payload), JSON.stringify(payload)).toBe(false);
  expect(stripPayload(payload)).toEqual(payload);
}

// Byte tổng hợp xác định, không phải vật liệu khóa thật.
const synthBytes = (seed: number) =>
  Array.from({ length: 32 }, (_, i) => (i * 37 + seed * 11 + 7) % 256);

// Node base64url bỏ đệm; khóa Fernet giữ '=' cuối (44 ký tự).
const pad44 = (value: string) => value.padEnd(44, '=');

const keyOf = (seed: number) =>
  pad44(Buffer.from(synthBytes(seed)).toString('base64url'));

// Khóa chỉ gồm chữ-số (không '-'/'_'): vẫn đúng hình Fernet,
// không phân biệt được với base64 thường nên fail-closed.
const alnumKey = (() => {
  for (let seed = 1; seed < 500; seed += 1) {
    const key = keyOf(seed);
    if (/^[A-Za-z0-9]{43}=$/.test(key)) return key;
  }
  throw new Error('không sinh được khóa chữ-số tổng hợp');
})();

// Khóa chứa cả '-' và '_' đặc trưng bảng urlsafe.
const urlsafeKey = (() => {
  for (let seed = 1; seed < 500; seed += 1) {
    const key = keyOf(seed);
    if (key.includes('-') && key.includes('_')) return key;
  }
  throw new Error('không sinh được khóa urlsafe tổng hợp');
})();

const KEY = keyOf(7);
const KEY_FRAGMENT = KEY.slice(8, 20);

// [tên, giá trị, mảnh đặc trưng để kiểm strip]
const KEYS: Array<[string, string, string]> = [
  ['plain', KEY, KEY_FRAGMENT],
  ['urlsafe-dash-underscore', urlsafeKey, urlsafeKey.slice(8, 20)],
  ['alphanumeric-only', alnumKey, alnumKey.slice(8, 20)],
  ['seed-11', keyOf(11), keyOf(11).slice(8, 20)],
  ['seed-23', keyOf(23), keyOf(23).slice(8, 20)],
  ['uppercase', KEY.toUpperCase(), KEY_FRAGMENT.toUpperCase()],
  ['percent-equals', KEY.replace('=', '%3D'), KEY_FRAGMENT],
  ['entity-equals', KEY.replace('=', '&#61;'), KEY_FRAGMENT],
  ['fullwidth-equals', KEY.replace('=', '＝'), KEY_FRAGMENT],
  ['quoted', `"${KEY}"`, KEY_FRAGMENT],
  ['backtick', `\`${KEY}\``, KEY_FRAGMENT],
  ['paren', `(${KEY})`, KEY_FRAGMENT],
];

describe('mrqc r56 s4 — khóa Fernet trần', () => {
  it('fixture đúng hình khóa Fernet 32 byte urlsafe-base64', () => {
    for (const [, value] of KEYS.slice(0, 5)) {
      expect(value).toMatch(/^[A-Za-z0-9_-]{43}=$/);
      expect(Buffer.from(value, 'base64url').length).toBe(32);
    }
    expect(urlsafeKey).toContain('-');
    expect(urlsafeKey).toContain('_');
    expect(alnumKey).toMatch(/^[A-Za-z0-9]{43}=$/);
  }, 60_000);

  it('mọi dạng khóa Fernet trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, value, fragment] of KEYS) {
      expectBlocked({ note: `trước ${value} sau` }, fragment);
      expectBlocked({ meta: { item: { value } } }, fragment);
      void name;
    }
    // Đảo ngược/rot13 toàn khóa vẫn bị chặn (rot13 giữ hình,
    // đảo ngược được cách đọc thay thế khôi phục).
    const reversedKey = [...KEY].reverse().join('');
    expectBlocked(
      { note: `trước ${reversedKey} sau` },
      reversedKey.slice(8, 20),
    );
    const rot13Key = KEY.replace(/[a-zA-Z]/g, (ch) => {
      const base = ch <= 'Z' ? 65 : 97;
      return String.fromCharCode(
        ((ch.charCodeAt(0) - base + 13) % 26) + base,
      );
    });
    expectBlocked({ note: rot13Key }, rot13Key.slice(8, 20));
    expectBlocked(
      { items: ['lành tính', { note: KEY }] },
      KEY_FRAGMENT,
    );
    expectBlocked(
      { data: new Map<string, unknown>([['note', KEY]]) },
      KEY_FRAGMENT,
    );
    expectBlocked(
      Object.assign(Object.create({ note: KEY }), { px: 0 }),
      KEY_FRAGMENT,
    );
    const fn = Object.assign(() => null, { note: KEY });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn })))
      .not.toContain(KEY_FRAGMENT);

    // Strip thay toàn khóa, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${KEY} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước null sau limit=100',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: KEY },
      }).success,
    ).toBe(false);
  }, 60_000);

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: KEY }) }, KEY_FRAGMENT],
      // Khóa trùng: khóa Fernet trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(KEY)},"note":"lành tính"}` },
        KEY_FRAGMENT],
      [{ data: `{'note':'${KEY}','note':'lành tính'}` },
        KEY_FRAGMENT],
      [{ data: b64(KEY) }, KEY_FRAGMENT],
      [{ data: b64(JSON.stringify({ note: KEY })) }, KEY_FRAGMENT],
      // YAML block scalar.
      [{ data: `note: |\n  ${KEY}\npx: 0\n` }, KEY_FRAGMENT],
      [{ data: `note=${encodeURIComponent(KEY)}&px=0` },
        KEY_FRAGMENT],
      [{ data: `<note>${KEY}</note>` }, KEY_FRAGMENT],
      [{ data: `<a href="?v=${encodeURIComponent(KEY)}">xem</a>` },
        KEY_FRAGMENT],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  }, 60_000);

  it('nhắc định dạng/placeholder/base64 văn bản không chặn oan', () => {
    const guid = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6']
      .join('-');
    // Base64 chuẩn của 32 byte chứa '+' hoặc '/': ngoài bảng
    // urlsafe nên không phải hình khóa Fernet.
    const standardB64 = (() => {
      for (let seed = 1; seed < 500; seed += 1) {
        const value = Buffer.from(synthBytes(seed)).toString('base64');
        if (value.includes('+') || value.includes('/')) return value;
      }
      throw new Error('không sinh được base64 chuẩn tổng hợp');
    })();
    // Base64url của văn bản in được / UTF-8 đúng 32 byte.
    const textB64 = pad44(Buffer.from(
      'khoa-noi-tong-hop-ben-nhan-01234', 'utf8',
    ).toString('base64url'));
    const utf8Head = Buffer.from('Khoa Nội tổng hợp', 'utf8');
    const utf8B64 = pad44(Buffer.concat([
      utf8Head,
      Buffer.alloc(32 - utf8Head.length, 0x20),
    ]).toString('base64url'));
    // Byte thưa kiểu định danh: đa số 0, vài byte khác 0.
    const sparseB64 = pad44(Buffer.from(
      Array.from({ length: 32 }, (_, i) => (i % 9 === 0 ? i + 1 : 0)),
    ).toString('base64url'));
    const benignCases: unknown[] = [
      // Nhắc tên định dạng không kèm vật liệu.
      { note: 'Fernet dùng khóa 32 byte urlsafe-base64, 44 ký tự' },
      // Placeholder x lặp/EXAMPLE/toàn 0/một byte lặp/chu kỳ/thưa.
      { note: `${'x'.repeat(43)}=` },
      { note: `EXAMPLE${KEY.slice(7)}` },
      { note: pad44(Buffer.alloc(32).toString('base64url')) },
      { note: pad44(Buffer.alloc(32, 0xab).toString('base64url')) },
      { note: `${'abcd'.repeat(10)}abc=` },
      { note: sparseB64 },
      // Base64 của văn bản, base64 chuẩn ngoài bảng urlsafe.
      { note: textB64 },
      { note: utf8B64 },
      { note: standardB64 },
      // Sai hình: 43 ký tự không đệm, 44 không đệm, cắt cụt.
      { note: KEY.slice(0, 43) },
      { note: `${KEY.slice(0, 43)}A` },
      { note: KEY.slice(0, 32) },
      // Hex 64, GUID, CCCD/mã bệnh nhân, metadata.
      { note: Buffer.from(synthBytes(7)).toString('hex') },
      { note: `mã máy ${guid} đã escrow, ngày 2027-01-01 giờ 08:00` },
      { note: 'CCCD 079201001234, mã bệnh nhân BN-2026-00123, limit=100' },
      {
        fernetEnabled: true,
        fernetKeyLength: 44,
        px: 0, flag: false, empty: [], nothing: null,
      },
      { data: '2027-01-01T08:00:00 INFO GetAppToken thành công px=0 limit=100' },
      { id: guid, empty: [], nothing: null, px: 0, flag: false },
    ];
    for (const payload of benignCases) expectBenign(payload);
  }, 60_000);

  it('Proxy giấu note fail-closed; GetAppToken + limit=100 giữ nguyên', () => {
    const hide = (
      target: Record<string, unknown>,
      visible: string[],
    ) =>
      new Proxy(target, {
        ownKeys: () => visible,
        getOwnPropertyDescriptor: (t, prop) =>
          typeof prop === 'string' && visible.includes(prop)
            ? { enumerable: true, configurable: true, value: t[prop] }
            : undefined,
      });

    const hidden = hide({ note: KEY, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden })))
      .not.toContain(KEY_FRAGMENT);
    expect(hasNonNullSecretField({ meta: { note: KEY } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: KEY },
      }).success,
    ).toBe(false);

    const row = {
      gh: '000001',
      name: 'Người Dùng 1',
      departmentCode: 'K01',
      departmentName: 'Khoa Nội tổng hợp',
      organizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
      organizeName: null,
      id: '41548378-4576-42eb-ad88-12ab690ab1a4',
      topOrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
      account: 'user01',
      languageType: null,
      userPassword: null,
      userSecretkey: null,
      mustChangePassword: null,
      locked: false,
      zt: '1',
    };
    const rows = Array.from({ length: 100 }, (_, i) => ({
      ...row,
      gh: String(i + 1).padStart(6, '0'),
      account: `user${String(i + 1).padStart(2, '0')}`,
    }));
    expect(
      SysUserPageDataSchema(0, 100).parse({ total: 100, rows }).rows,
    ).toHaveLength(100);
    expect(() =>
      SysUserPageDataSchema(0, 100).parse({
        total: 100,
        rows: rows.map((r, i) =>
          i === 99 ? { ...r, note: KEY } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Khóa dán nhầm ${KEY}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(KEY_FRAGMENT);
    expect(
      normalizeGrid(
        {
          rows: [{ Id: 'l1', Description: 'Đăng nhập thành công' }],
          total: 1, page: 1, records: 1,
        },
        normalizeSysLog,
      ).rows[0]?.description,
    ).toBe('Đăng nhập thành công');
    expect(() =>
      normalizeGrid(
        {
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: KEY } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 60_000);
});
