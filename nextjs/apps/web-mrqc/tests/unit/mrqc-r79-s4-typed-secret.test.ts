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
 * mrqc vòng 79 S4 — họ khóa bí mật NEAR trần chưa bao phủ:
 * định dạng keypair NEAR dùng chung tiền tố đường cong cho cả
 * khóa công khai lẫn bí mật, phân biệt bằng độ dài payload
 * base58 — `ed25519:` + 64 byte (32 byte seed + 32 byte khóa
 * công khai) là bí mật, chỉ 32 byte là công khai;
 * `secp256k1:` + 32 byte là bí mật, 64 byte là công khai.
 * Dạng bí mật nằm dưới khóa lành tính/giữa văn xuôi từng lọt
 * nguyên vẹn vì không kèm tên credential. Nay nhận diện theo
 * tiền tố đường cong + giải base58 đúng độ dài bí mật từng họ
 * + vật liệu thật (không toàn 0/một byte lặp), kể cả tiền tố
 * viết hoa, xuống dòng thụt lề/nhóm khoảng trắng, rồi
 * fail-closed mọi cửa (guard/strip/schema, JSON trùng
 * khóa/base64/một-nháy, YAML/query/XML, Map, tách field
 * mảnh). Khóa công khai cùng tiền tố (ed25519 32 byte,
 * secp256k1 64 byte), nhắc tên định dạng, sai độ dài payload,
 * ký tự ngoài bảng base58, placeholder toàn 0/một byte lặp,
 * metadata, CCCD/GUID, GetAppToken Token JWT +
 * MustChangePassword, lưới người dùng limit=100, nhật ký lành
 * tính và []/0/null/false giữ nguyên. Fixture sinh tại chỗ:
 * tiền tố ghép mảnh ngắn, payload byte tổng hợp mã hóa base58
 * tại chỗ, không commit khóa dạng thật. Residual: base58 trần
 * không tiền tố đường cong (mơ hồ chữ ký 64 byte cùng hình),
 * khóa NEAR dạng hex/JSON keystore có mật khẩu, passphrase
 * tự do.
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
const synth = (length: number, seed: number) =>
  Array.from({ length }, (_, i) => (seed + i * 37 + i * i * 3) % 256);

// --- Bộ mã hóa base58 chỉ để sinh fixture ------------------------
const ALPHABET = [
  '123456789ABCDEFGH', 'JKLMNPQRSTUVWXYZ',
  'abcdefghijkmnopqrstuvwxyz',
].join('');
const base58 = (bytes: number[]) => {
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros += 1;
  const digits: number[] = [];
  for (let i = zeros; i < bytes.length; i += 1) {
    let carry = bytes[i];
    for (let j = 0; j < digits.length; j += 1) {
      carry += digits[j] * 256;
      digits[j] = carry % 58;
      carry = Math.floor(carry / 58);
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = Math.floor(carry / 58);
    }
  }
  return (
    ALPHABET[0].repeat(zeros) +
    digits.reverse().map((digit) => ALPHABET[digit]).join('')
  );
};

// Tiền tố đường cong ghép mảnh ngắn.
const ED = ['ed', '25519', ':'].join('');
const K1 = ['secp', '256k1', ':'].join('');
const nearKey = (prefix: string, length: number, seed: number) =>
  prefix + base58(synth(length, seed));

const NEAR_ED = nearKey(ED, 64, 11);
const NEAR_ED2 = nearKey(ED, 64, 23);
const NEAR_K1 = nearKey(K1, 32, 37);
// Tiền tố viết hoa, thân base58 giữ nguyên (base58 phân biệt hoa thường).
const NEAR_ED_CAPS = ED.toUpperCase() + NEAR_ED.slice(ED.length);
const NEAR_WRAPPED =
  `${NEAR_ED2.slice(0, 48)}\n  ${NEAR_ED2.slice(48)}`;
const NEAR_GROUPED =
  NEAR_K1.slice(0, K1.length) +
  (NEAR_K1.slice(K1.length).match(/.{1,8}/g) ?? []).join(' ');

// [tên, giá trị, mảnh đặc trưng để kiểm strip]
const KEYS: Array<[string, string, string]> = [
  ['near-ed25519-64', NEAR_ED, NEAR_ED.slice(0, 48)],
  ['near-ed25519-64-b', NEAR_ED2, NEAR_ED2.slice(0, 48)],
  ['near-secp256k1-32', NEAR_K1, NEAR_K1.slice(0, 40)],
  ['near-ed25519-caps', NEAR_ED_CAPS, NEAR_ED.slice(ED.length, 48)],
  ['near-ed25519-wrapped', NEAR_WRAPPED, NEAR_ED2.slice(48, 72)],
  ['near-secp256k1-grouped', NEAR_GROUPED, NEAR_K1.slice(K1.length, K1.length + 8)],
];

describe('mrqc r79 s4 — khóa bí mật NEAR trần (ed25519/secp256k1 base58)', () => {
  it('fixture đúng hình dạng từng họ', () => {
    expect(NEAR_ED.startsWith(ED)).toBe(true);
    expect(NEAR_ED.length).toBeGreaterThan(ED.length + 80);
    expect(NEAR_K1.startsWith(K1)).toBe(true);
    expect(NEAR_K1.length).toBeGreaterThan(K1.length + 40);
  });

  it('mọi họ khóa trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, value, fragment] of KEYS) {
      expectBlocked({ note: `trước ${value} sau` }, fragment);
      expectBlocked({ meta: { item: { value } } }, fragment);
      void name;
    }
    expectBlocked({ items: ['lành tính', { note: NEAR_ED }] },
      NEAR_ED.slice(0, 48));
    expectBlocked(
      { data: new Map<string, unknown>([['note', NEAR_K1]]) },
      NEAR_K1.slice(0, 40),
    );

    // Strip chỉ thay đoạn khóa, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${NEAR_ED} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước null sau limit=100',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      stripPayload({ note: `đầu\n${NEAR_WRAPPED}\ncuối limit=100` }).note,
    ).toBe('đầu\nnull\ncuối limit=100');
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: NEAR_K1 },
      }).success,
    ).toBe(false);
  });

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML/tách mảnh bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: NEAR_ED }) }, NEAR_ED.slice(0, 48)],
      // Khóa trùng: khóa bí mật trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(NEAR_ED2)},"note":"lành tính"}` },
        NEAR_ED2.slice(0, 48)],
      [{ data: `{"note":"${NEAR_K1}","note":"lành tính"}` },
        NEAR_K1.slice(0, 40)],
      [{ data: `{'note':'${NEAR_ED}','note':'lành tính'}` },
        NEAR_ED.slice(0, 48)],
      [{ data: b64(NEAR_ED_CAPS) }, NEAR_ED.slice(ED.length, 48)],
      [{ data: b64(JSON.stringify({ note: NEAR_K1 })) },
        NEAR_K1.slice(0, 40)],
      // YAML block scalar: thân khóa xuống dòng thụt lề hai khoảng trắng.
      [{ data: 'note: |\n  ' + NEAR_WRAPPED.replace('\n', '\n  ') +
        '\npx: 0\n' },
        NEAR_ED2.slice(48, 72)],
      [{ data: `note=${encodeURIComponent(NEAR_ED)}&px=0` },
        NEAR_ED.slice(0, 48)],
      [{ data: `<note>${NEAR_K1}</note>` }, NEAR_K1.slice(0, 40)],
      // Tách field mảnh ghép lại thành khóa nguyên vẹn.
      [{ parts: [NEAR_ED.slice(0, 44), NEAR_ED.slice(44)] },
        NEAR_ED.slice(44, 68)],
      [{ note1: NEAR_K1.slice(0, 28), note2: NEAR_K1.slice(28) },
        NEAR_K1.slice(28, 48)],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  });

  it('khóa công khai cùng tiền tố/sai cấu trúc không chặn oan', () => {
    const benignCases: unknown[] = [
      // Khóa công khai NEAR: ed25519 32 byte, secp256k1 64 byte.
      { note: nearKey(ED, 32, 83) },
      { note: nearKey(K1, 64, 89) },
      { note: `khóa công khai ${nearKey(ED, 32, 97)} limit=100` },
      // Nhắc tên định dạng không kèm vật liệu.
      { note: `chính sách cấm lưu ${ED} và ${K1} trong hồ sơ limit=100` },
      // Sai độ dài payload bí mật (48/33 byte) và cắt cụt.
      { note: nearKey(ED, 48, 101) },
      { note: nearKey(ED, 63, 103) },
      { note: nearKey(K1, 33, 107) },
      { note: NEAR_ED.slice(0, 52) },
      { note: NEAR_K1.slice(0, -4) },
      // Ký tự ngoài bảng base58 (0/O/I/l) trong thân.
      { note: ED + '0'.repeat(88) },
      { note: K1 + 'O'.repeat(44) },
      // Payload toàn 0 / một byte lặp là placeholder.
      { note: ED + base58(new Array(64).fill(0)) },
      { note: ED + base58(new Array(64).fill(0x11)) },
      { note: K1 + base58(new Array(32).fill(0)) },
      { note: K1 + base58(new Array(32).fill(0x22)) },
      {
        keyType: 'ed25519',
        nearKeyLength: 96,
        nearEnabled: true,
        px: 0, flag: false, empty: [], nothing: null,
      },
      { cccd: '079201001234', note: 'limit=100' },
      { data: '2027-01-01T08:00:00 INFO GetAppToken thành công px=0 limit=100' },
      {
        id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        empty: [], nothing: null, px: 0, flag: false,
      },
    ];
    for (const payload of benignCases) expectBenign(payload);
  });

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

    const hidden = hide({ note: NEAR_ED, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden })))
      .not.toContain(NEAR_ED.slice(0, 48));
    expect(hasNonNullSecretField({ meta: { note: NEAR_K1 } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    const parsed = AppTokenSchema.parse({
      Token: fakeJwt,
      MustChangePassword: true,
    }) as { Token: string; MustChangePassword?: boolean };
    expect(parsed.Token).toBe(fakeJwt);
    expect(parsed.MustChangePassword).toBe(true);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        MustChangePassword: false,
        meta: { note: NEAR_ED },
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
          i === 99 ? { ...r, note: NEAR_K1 } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Khóa ${NEAR_ED}` }],
        total: 1,
        page: 1,
        records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(NEAR_ED.slice(0, 48));
    expect(
      normalizeGrid(
        {
          rows: [{ Id: 'l1', Description: 'Đăng nhập thành công' }],
          total: 1,
          page: 1,
          records: 1,
        },
        normalizeSysLog,
      ).rows[0]?.description,
    ).toBe('Đăng nhập thành công');
    expect(() =>
      normalizeGrid(
        {
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: NEAR_K1 } }],
          total: 1,
          page: 1,
          records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
