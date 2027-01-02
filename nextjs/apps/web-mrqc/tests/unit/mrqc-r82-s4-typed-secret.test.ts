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
 * mrqc vòng 82 S4 — họ token dịch vụ 1Password trần chưa bao
 * phủ: service account token mang tiền tố cố định ops_ + thân
 * base64/base64url của JSON SRPx (thân bắt đầu eyJ, dài hàng
 * trăm ký tự; chuẩn scanner công khai lấy ngưỡng thân sau
 * eyJ từ 250 ký tự) nằm dưới khóa lành tính/giữa văn xuôi
 * từng lọt nguyên vẹn vì không kèm tên credential và tiền tố
 * này chưa có trong bảng token vendor vòng 37 (kiểm chứng
 * trên nền f63f803f5: grep ops_ trong strip-payload = 0;
 * Doppler dp.st./dp.sa./dp.ct./dp.scim./dp.audit. đã có từ
 * vòng 37, Airtable/Tailscale/NEAR/Move-chain/passphrase
 * KDF/BIP39/SLIP39/PAN/IBAN/webhook đã đóng các vòng trước).
 * Nay nhận diện theo tiền tố (kể cả viết hoa) + thân eyJ +
 * đúng charset base64/base64url + vật liệu thật (trộn
 * hoa/thường/số, đủ ký tự phân biệt, không placeholder
 * EXAMPLE/PLACEHOLDER/REDACTED/lặp một ký tự), kể cả xuống
 * dòng thụt lề/nhóm khoảng trắng và hậu tố dính sau token,
 * rồi fail-closed mọi cửa (guard/strip/schema, JSON trùng
 * khóa/base64/một-nháy, YAML/query/XML, Map, tách field
 * mảnh). Nhắc tên tiền tố, thân ngắn/cắt cụt dưới ngưỡng,
 * thân không bắt đầu eyJ, placeholder/lặp một ký tự, tham
 * chiếu op:// công khai, metadata, CCCD/GUID, GetAppToken
 * Token JWT + MustChangePassword, lưới người dùng limit=100,
 * nhật ký lành tính và []/0/null/false giữ nguyên. Fixture
 * sinh tại chỗ: tiền tố/thân ghép mảnh ngắn từ bảng ký tự
 * tổng hợp, không commit token dạng thật. Residual: token
 * 1Password đổi định dạng (thân ngắn hơn ngưỡng/không bắt
 * đầu eyJ), Connect token và Events API token không tiền tố
 * cố định, passphrase tự do.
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

// Thân tổng hợp xác định từ bảng ký tự ghép mảnh, không phải
// vật liệu token thật.
const ALPHABET = [
  'ABCDEFGHJKLMNPQRSTUVWXYZ',
  'abcdefghijkmnpqrstuvwxyz',
  '123456789',
].join('');
const synth = (length: number, seed: number) => {
  let state = seed;
  let out = '';
  for (let i = 0; i < length; i += 1) {
    state = (state * 1103515245 + 12345) % 2147483648;
    out += ALPHABET[(state >> 16) % ALPHABET.length];
  }
  return out;
};

// Tiền tố ghép mảnh ngắn.
const HEAD = ['o', 'ps', '_ey', 'J'].join('');
const TOKEN = `${HEAD}${synth(280, 987654321)}`;
// Biến thể charset base64url/base64 chuẩn (-_+/ rải trong thân)
// và đệm = cuối thân.
const MIXED_BODY = [...synth(276, 123456789)]
  .map((ch, i) => (i % 61 === 30 ? '-_+/'.charAt((i / 61 | 0) % 4) : ch))
  .join('');
const MIXED = `${HEAD}${MIXED_BODY}==`;
const CAPS = HEAD.slice(0, 4).toUpperCase() + TOKEN.slice(4);
const WRAPPED = `${TOKEN.slice(0, 120)}\n  ${TOKEN.slice(120)}`;
const GROUPED = (TOKEN.match(/.{1,8}/g) ?? []).join(' ');

// [tên, giá trị, mảnh đặc trưng để kiểm strip]
const KEYS: Array<[string, string, string]> = [
  ['onepassword-service', TOKEN, TOKEN.slice(40, 72)],
  ['onepassword-mixed-charset', MIXED, MIXED.slice(40, 72)],
  ['onepassword-caps-prefix', CAPS, TOKEN.slice(40, 72)],
  ['onepassword-wrapped', WRAPPED, TOKEN.slice(120, 152)],
  ['onepassword-grouped', GROUPED, TOKEN.slice(64, 72)],
];

describe('mrqc r82 s4 — token dịch vụ 1Password trần (ops_)', () => {
  it('fixture đúng hình dạng họ token', () => {
    expect(TOKEN.startsWith(HEAD)).toBe(true);
    expect(TOKEN.length).toBeGreaterThanOrEqual(4 + 3 + 250);
    expect(/^[A-Za-z0-9+/=_-]+$/.test(TOKEN.slice(4))).toBe(true);
    expect(/[A-Z]/.test(TOKEN)).toBe(true);
    expect(/[a-z]/.test(TOKEN)).toBe(true);
    expect(/[0-9]/.test(TOKEN)).toBe(true);
    expect(new Set(TOKEN).size).toBeGreaterThanOrEqual(20);
  });

  it('mọi dạng token trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, value, fragment] of KEYS) {
      expectBlocked({ note: `trước ${value} sau` }, fragment);
      expectBlocked({ meta: { item: { value } } }, fragment);
      void name;
    }
    expectBlocked({ items: ['lành tính', { note: TOKEN }] },
      TOKEN.slice(40, 72));
    expectBlocked(
      { data: new Map<string, unknown>([['note', TOKEN]]) },
      TOKEN.slice(40, 72),
    );
    // Hậu tố dính sau token/ngoặc bao không che được thân.
    expectBlocked({ note: `${TOKEN}-extra` }, TOKEN.slice(40, 72));
    expectBlocked({ note: `(${TOKEN}).` }, TOKEN.slice(40, 72));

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
      stripPayload({ note: `đầu\n${WRAPPED}\ncuối limit=100` }).note,
    ).toBe('đầu\nnull\ncuối limit=100');
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: TOKEN },
      }).success,
    ).toBe(false);
  });

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML/tách mảnh bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: TOKEN }) }, TOKEN.slice(40, 72)],
      // Khóa trùng: token trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(TOKEN)},"note":"lành tính"}` },
        TOKEN.slice(40, 72)],
      [{ data: `{'note':'${TOKEN}','note':'lành tính'}` },
        TOKEN.slice(40, 72)],
      [{ data: b64(TOKEN) }, TOKEN.slice(40, 72)],
      [{ data: b64(JSON.stringify({ note: TOKEN })) },
        TOKEN.slice(40, 72)],
      // YAML block scalar: thân token xuống dòng thụt lề.
      [{ data: 'note: |\n  ' + WRAPPED.replace('\n', '\n  ') +
        '\npx: 0\n' },
        TOKEN.slice(120, 152)],
      [{ data: `note=${encodeURIComponent(MIXED)}&px=0` },
        MIXED.slice(40, 72)],
      [{ data: `<note>${TOKEN}</note>` }, TOKEN.slice(40, 72)],
      // Tách field mảnh ghép lại thành token nguyên vẹn.
      [{ parts: [TOKEN.slice(0, 140), TOKEN.slice(140)] },
        TOKEN.slice(140, 172)],
      [{ note1: TOKEN.slice(0, 140), note2: TOKEN.slice(140) },
        TOKEN.slice(140, 172)],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  });

  it('nhắc tên/thân ngắn/placeholder/tham chiếu công khai không chặn oan', () => {
    const benignCases: unknown[] = [
      // Nhắc tên định dạng không kèm vật liệu.
      { note: `chính sách cấm lưu ${HEAD.slice(0, 4)} limit=100` },
      { note: `${HEAD.slice(0, 4)} là tiền tố token dịch vụ` },
      // Thân ngắn/cắt cụt dưới ngưỡng 250 sau eyJ.
      { note: `${HEAD}${synth(60, 111)}` },
      { note: TOKEN.slice(0, 120) },
      // Thân dài nhưng không bắt đầu eyJ (không phải JSON SRPx).
      { note: `${HEAD.slice(0, 4)}${synth(280, 222)}` },
      // Placeholder EXAMPLE/lặp một ký tự/toàn chữ thường.
      { note: `${HEAD}EXAMPLE${synth(280, 333)}` },
      { note: `${HEAD}${'x'.repeat(280)}` },
      { note: `${HEAD}${'abcdefgh'.repeat(36)}` },
      // Tham chiếu op:// công khai và metadata.
      { note: 'op://vault/item/username limit=100' },
      {
        keyType: 'ops',
        vendor: 'onepassword',
        serviceEnabled: true,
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

    const hidden = hide({ note: TOKEN, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden })))
      .not.toContain(TOKEN.slice(40, 72));
    expect(hasNonNullSecretField({ meta: { note: TOKEN } })).toBe(true);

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
        rows: [{ Id: 'l1', Description: `Token ${TOKEN}` }],
        total: 1,
        page: 1,
        records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(TOKEN.slice(40, 72));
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: TOKEN } }],
          total: 1,
          page: 1,
          records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
