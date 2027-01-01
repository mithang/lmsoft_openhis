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
 * mrqc vòng 54 S4 — token Fernet trần (Python cryptography:
 * base64url của 0x80 + timestamp 8 byte + IV 16 byte +
 * ciphertext AES-CBC bội khối 16 + HMAC-SHA256 32 byte) nằm
 * dưới khóa lành tính/giữa văn xuôi từng lọt nguyên vẹn vì
 * không kèm tên credential và không có magic chữ như
 * Salted__/os_crypt vòng 45 — dịch vụ tích hợp HIS viết bằng
 * Python dán token mã hóa chứa dữ liệu/credential vào ghi chú
 * hay nhật ký là lộ vật liệu giải mã được bằng khóa Fernet.
 * Ứng viên ưu tiên của vòng (URL kết nối scheme://user:pass@
 * host: mongodb+srv/redis/amqp/postgres/mysql) đã được bao
 * phủ từ vòng 24 nên vòng này đóng họ Fernet, residual trực
 * tiếp của blob mã hóa vòng 45. Nay fail-closed mọi cửa
 * (guard/strip/schema, JSON trùng khóa/base64/một-nháy, YAML
 * block/query/XML, Map/prototype/function, Proxy giấu note)
 * theo version + timestamp từ năm 2000 + đúng cấu trúc thân;
 * strip chỉ thay đoạn token, giữ văn còn lại. Nhắc tên
 * Fernet/tiền tố trần, sai version, timestamp trước 2000,
 * thân cắt cụt/lệch khối, placeholder x lặp/toàn 0, base64
 * văn bản lành tính, metadata, CCCD/mã bệnh nhân, GetAppToken
 * Token JWT, lưới người dùng limit=100, nhật ký lành tính và
 * []/0/null/false giữ nguyên. Fixture sinh tại chỗ từ byte
 * tổng hợp, không commit token dạng thật. Residual: khóa
 * Fernet 32 byte trần (mơ hồ base64 thường như WireGuard),
 * token timestamp trước 2000/cắt cụt/nhóm khoảng trắng,
 * mnemonic BIP39, PASETO trần, authority user:pass@host
 * thiếu scheme là họ khác, chưa đóng.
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

// Byte tổng hợp xác định, không phải vật liệu mã hóa thật.
const synthBytes = (length: number, seed: number) =>
  Array.from({ length }, (_, i) => (i * 37 + seed * 11 + 7) % 256);

// Token Fernet tổng hợp: version + timestamp + IV + thân bội
// khối 16 + HMAC 32 byte, đúng bố cục đặc tả.
function fernetBytes(
  cipherBlocks = 2,
  seed = 7,
  timestamp = 1767225600,
  version = 0x80,
): Buffer {
  const header = Buffer.alloc(9);
  header[0] = version;
  header.writeBigUInt64BE(BigInt(timestamp), 1);
  return Buffer.concat([
    header,
    Buffer.from(synthBytes(16, seed)),
    Buffer.from(synthBytes(cipherBlocks * 16, seed + 1)),
    Buffer.from(synthBytes(32, seed + 2)),
  ]);
}

const TOKEN = fernetBytes().toString('base64url');
const TOKEN_FRAGMENT = TOKEN.slice(16, 28);
const TOKEN_MIN = fernetBytes(1, 13).toString('base64url');
const TOKEN_LONG = fernetBytes(8, 19).toString('base64url');

// Dạng base64 chuẩn (+/ thay -_): tìm seed tổng hợp cho ra cả
// hai ký tự để kiểm đường giải mã không chỉ base64url.
const TOKEN_STD = (() => {
  for (let seed = 1; seed < 200; seed += 1) {
    const candidate = fernetBytes(2, seed).toString('base64');
    if (candidate.includes('+') && candidate.includes('/')) return candidate;
  }
  throw new Error('không sinh được fixture base64 chuẩn');
})();

const wrap64 = (token: string) =>
  (token.match(/.{1,64}/g) ?? []).join('\n  ');

// [tên, giá trị, mảnh đặc trưng để kiểm strip]
const TOKENS: Array<[string, string, string]> = [
  ['base64url-pad', TOKEN, TOKEN_FRAGMENT],
  ['base64url-nopad', TOKEN.replace(/=+$/, ''), TOKEN_FRAGMENT],
  ['base64-std', TOKEN_STD, TOKEN_STD.slice(16, 28)],
  ['min-one-block', TOKEN_MIN, TOKEN_MIN.slice(16, 28)],
  ['long', TOKEN_LONG, TOKEN_LONG.slice(40, 52)],
  ['hex-lower', fernetBytes().toString('hex'),
    fernetBytes().toString('hex').slice(40, 56)],
  ['hex-upper', fernetBytes().toString('hex').toUpperCase(),
    fernetBytes().toString('hex').toUpperCase().slice(40, 56)],
  ['wrapped-64', wrap64(TOKEN_LONG), TOKEN_LONG.slice(80, 92)],
  ['quoted', `"${TOKEN}"`, TOKEN_FRAGMENT],
  ['backtick', `\`${TOKEN}\``, TOKEN_FRAGMENT],
];

describe('mrqc r54 s4 — token Fernet trần', () => {
  it('fixture đúng bố cục Fernet; URL kết nối scheme đã bao phủ', () => {
    const raw = Buffer.from(TOKEN, 'base64url');
    expect(raw[0]).toBe(0x80);
    expect(Number(raw.readBigUInt64BE(1))).toBe(1767225600);
    expect(raw.length).toBe(9 + 16 + 32 + 32);
    expect(TOKEN.startsWith('gAAAAA')).toBe(true);
    expect(Buffer.from(TOKEN_MIN, 'base64url').length).toBe(73);

    // Ứng viên ưu tiên của vòng đã đóng từ vòng 24: mật khẩu
    // userinfo của mọi scheme kết nối bị thay null, giữ phần
    // còn lại của URL.
    const pass = ['Synth', 'Pass', 'w0rd', '42'].join('');
    for (const scheme of [
      'mongodb+srv', 'redis', 'amqp', 'postgres', 'mysql',
    ]) {
      const url = `${scheme}://his_app:${pass}@db.example.vn:5432/his`;
      expect(hasNonNullSecretField({ note: url }), scheme).toBe(true);
      expect(stripPayload({ note: url })).toEqual({
        note: `${scheme}://his_app:null@db.example.vn:5432/his`,
      });
    }
    expect(
      stripPayload({ note: `redis://:${pass}@cache.example.vn/0` }),
    ).toEqual({ note: 'redis://:null@cache.example.vn/0' });
  }, 60_000);

  it('mọi dạng token Fernet trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, value, fragment] of TOKENS) {
      expectBlocked({ note: `trước ${value} sau` }, fragment);
      expectBlocked({ meta: { item: { value } } }, fragment);
      void name;
    }
    expectBlocked(
      { items: ['lành tính', { note: TOKEN }] },
      TOKEN_FRAGMENT,
    );
    expectBlocked(
      { data: new Map<string, unknown>([['note', TOKEN]]) },
      TOKEN_FRAGMENT,
    );
    expectBlocked(
      Object.assign(Object.create({ note: TOKEN }), { px: 0 }),
      TOKEN_FRAGMENT,
    );
    const fn = Object.assign(() => null, { note: TOKEN });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn })))
      .not.toContain(TOKEN_FRAGMENT);

    // Strip chỉ thay đoạn token, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${TOKEN} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước null sau limit=100',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: TOKEN },
      }).success,
    ).toBe(false);
  }, 60_000);

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: TOKEN }) }, TOKEN_FRAGMENT],
      // Khóa trùng: token trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(TOKEN)},"note":"lành tính"}` },
        TOKEN_FRAGMENT],
      [{ data: `{'note':'${TOKEN}','note':'lành tính'}` },
        TOKEN_FRAGMENT],
      [{ data: b64(TOKEN) }, TOKEN_FRAGMENT],
      [{ data: b64(JSON.stringify({ note: TOKEN })) }, TOKEN_FRAGMENT],
      // YAML block scalar: token xuống dòng thụt lề hai khoảng trắng.
      [{ data: `note: |\n  ${wrap64(TOKEN_LONG)}\npx: 0\n` },
        TOKEN_LONG.slice(80, 92)],
      [{ data: `note=${encodeURIComponent(TOKEN)}&px=0` },
        TOKEN_FRAGMENT],
      [{ data: `<note>${TOKEN}</note>` }, TOKEN_FRAGMENT],
      [{ data: `<a href="?v=${encodeURIComponent(TOKEN)}">xem</a>` },
        TOKEN_FRAGMENT],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  }, 60_000);

  it('sai version/timestamp/cắt cụt/placeholder/metadata không chặn oan', () => {
    const keyId = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6']
      .join('-');
    const benignTextB64 = b64(
      'Báo cáo chất lượng hồ sơ bệnh án quý này đạt chỉ tiêu, ' +
      'không có sự cố nghiêm trọng nào được ghi nhận trong kỳ.',
    );
    const benignCases: unknown[] = [
      // Nhắc tên định dạng/tiền tố trần không kèm vật liệu.
      { note: 'mã hóa Fernet (Python cryptography), token bắt đầu gAAAAA' },
      { note: 'gAAAAA' },
      // Sai version byte (0x81 thay 0x80).
      { note: fernetBytes(2, 7, 1767225600, 0x81).toString('base64url') },
      // Timestamp trước năm 2000 và timestamp 0.
      { note: fernetBytes(2, 7, 631152000).toString('base64url') },
      { note: fernetBytes(2, 7, 0).toString('base64url') },
      // Cắt cụt 4 ký tự cuối: thân không còn bội khối.
      { note: TOKEN.slice(0, -4) },
      // Thân lệch khối: chèn thêm 1 byte vào ciphertext.
      {
        note: Buffer.concat([
          fernetBytes().subarray(0, 41),
          Buffer.from([0x5a]),
          fernetBytes().subarray(41),
        ]).toString('base64url'),
      },
      // Placeholder x lặp sau tiền tố và đuôi toàn 0.
      { note: `gAAAAA${'x'.repeat(110)}` },
      {
        note: Buffer.concat([
          fernetBytes().subarray(0, 9),
          Buffer.alloc(16 + 32 + 32),
        ]).toString('base64url'),
      },
      // Base64 văn bản lành tính dài, GUID, CCCD/mã bệnh nhân.
      { note: benignTextB64 },
      { note: `mã máy ${keyId} đã escrow, ngày 2027-01-01 giờ 08:00` },
      { note: 'CCCD 079201001234, mã bệnh nhân BN-2026-00123, limit=100' },
      {
        fernetEnabled: true,
        fernetVersion: 'v1',
        px: 0, flag: false, empty: [], nothing: null,
      },
      { data: '2027-01-01T08:00:00 INFO GetAppToken thành công px=0 limit=100' },
      { id: keyId, empty: [], nothing: null, px: 0, flag: false },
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

    const hidden = hide({ note: TOKEN, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden })))
      .not.toContain(TOKEN_FRAGMENT);
    expect(hasNonNullSecretField({ meta: { note: TOKEN } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: TOKEN },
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
          i === 99 ? { ...r, note: TOKEN } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Token dán nhầm ${TOKEN}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(TOKEN_FRAGMENT);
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: TOKEN } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 60_000);
});
