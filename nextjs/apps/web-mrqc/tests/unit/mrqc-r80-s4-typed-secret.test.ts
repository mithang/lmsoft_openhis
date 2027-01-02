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
 * mrqc vòng 80 S4 — họ khóa Tailscale trần chưa bao phủ:
 * auth key / API access token / OAuth client secret mang tiền
 * tố cố định hai đoạn (loại auth/api/client + đoạn định danh +
 * đoạn bí mật, cùng dạng legacy một đoạn dài) nằm dưới khóa
 * lành tính/giữa văn xuôi từng lọt nguyên vẹn vì không kèm tên
 * credential và tiền tố này chưa có trong bảng token vendor
 * vòng 37. Nay nhận diện theo tiền tố loại + đúng cấu trúc đoạn
 * + vật liệu thật (trộn chữ/số, không placeholder/lặp một ký
 * tự), kể cả tiền tố viết hoa, xuống dòng thụt lề/nhóm khoảng
 * trắng và hậu tố gạch nối dính sau khóa, rồi fail-closed mọi
 * cửa (guard/strip/schema, JSON trùng khóa/base64/một-nháy,
 * YAML/query/XML, Map, tách field mảnh). Nhắc tên tiền tố,
 * thân ngắn/thiếu đoạn bí mật, placeholder EXAMPLE/xxxx/lặp
 * một ký tự, đoạn bí mật toàn chữ thường không số, metadata,
 * CCCD/GUID, GetAppToken Token JWT + MustChangePassword, lưới
 * người dùng limit=100, nhật ký lành tính và []/0/null/false
 * giữ nguyên. Fixture sinh tại chỗ: tiền tố/thân ghép mảnh
 * ngắn từ bảng ký tự tổng hợp, không commit khóa dạng thật.
 * Residual: khóa Tailscale loại mới ngoài auth/api/client,
 * thân legacy ngắn hơn 24 ký tự, passphrase tự do.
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
// vật liệu khóa thật.
const ALPHABET = [
  'ABCDEFGHJKLMNPQRSTUVWXYZ',
  'abcdefghijkmnpqrstuvwxyz',
  '123456789',
].join('');
const synth = (length: number, seed: number) =>
  Array.from(
    { length },
    (_, i) => ALPHABET[(seed + i * 17 + i * i * 5) % ALPHABET.length],
  ).join('');

// Tiền tố ghép mảnh ngắn.
const HEAD = ['ts', 'key', '-'].join('');
const tsKey = (kind: string, seed: number) =>
  `${HEAD}${kind}-${synth(12, seed)}-${synth(24, seed + 7)}`;

const AUTH = tsKey('auth', 11);
const API = tsKey('api', 23);
const CLIENT = tsKey('client', 37);
const LEGACY = `${HEAD}auth-${synth(32, 53)}`;
const CAPS = HEAD.toUpperCase() + AUTH.slice(HEAD.length);
const WRAPPED = `${API.slice(0, 30)}\n  ${API.slice(30)}`;
const GROUPED =
  `${HEAD}client-` +
  (CLIENT.slice(HEAD.length + 'client-'.length).match(/.{1,8}/g) ?? []).join(' ');

// [tên, giá trị, mảnh đặc trưng để kiểm strip]
const KEYS: Array<[string, string, string]> = [
  ['tailscale-auth', AUTH, AUTH.slice(12, 36)],
  ['tailscale-api', API, API.slice(11, 35)],
  ['tailscale-client', CLIENT, CLIENT.slice(14, 38)],
  ['tailscale-legacy', LEGACY, LEGACY.slice(12, 36)],
  ['tailscale-caps', CAPS, AUTH.slice(12, 36)],
  ['tailscale-wrapped', WRAPPED, API.slice(30, 46)],
  ['tailscale-grouped', GROUPED, CLIENT.slice(13, 21)],
];

describe('mrqc r80 s4 — khóa Tailscale trần (auth/api/client)', () => {
  it('fixture đúng hình dạng từng họ', () => {
    expect(AUTH.startsWith(`${HEAD}auth-`)).toBe(true);
    expect(API.startsWith(`${HEAD}api-`)).toBe(true);
    expect(CLIENT.startsWith(`${HEAD}client-`)).toBe(true);
    expect(LEGACY.split('-')).toHaveLength(3);
    expect(AUTH.split('-')).toHaveLength(4);
  });

  it('mọi họ khóa trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, value, fragment] of KEYS) {
      expectBlocked({ note: `trước ${value} sau` }, fragment);
      expectBlocked({ meta: { item: { value } } }, fragment);
      void name;
    }
    expectBlocked({ items: ['lành tính', { note: AUTH }] },
      AUTH.slice(12, 36));
    expectBlocked(
      { data: new Map<string, unknown>([['note', API]]) },
      API.slice(11, 35),
    );
    // Hậu tố gạch nối dính sau khóa không che được đoạn bí mật.
    expectBlocked({ note: `${CLIENT}-extra` }, CLIENT.slice(14, 38));

    // Strip chỉ thay đoạn khóa, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${AUTH} sau limit=100`,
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
        Id: 1, Name: 'A', data: { note: API },
      }).success,
    ).toBe(false);
  });

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML/tách mảnh bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: AUTH }) }, AUTH.slice(12, 36)],
      // Khóa trùng: khóa bí mật trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(API)},"note":"lành tính"}` },
        API.slice(11, 35)],
      [{ data: `{"note":"${CLIENT}","note":"lành tính"}` },
        CLIENT.slice(14, 38)],
      [{ data: `{'note':'${AUTH}','note':'lành tính'}` },
        AUTH.slice(12, 36)],
      [{ data: b64(CAPS) }, AUTH.slice(12, 36)],
      [{ data: b64(JSON.stringify({ note: API })) },
        API.slice(11, 35)],
      // YAML block scalar: thân khóa xuống dòng thụt lề hai khoảng trắng.
      [{ data: 'note: |\n  ' + WRAPPED.replace('\n', '\n  ') +
        '\npx: 0\n' },
        API.slice(30, 46)],
      [{ data: `note=${encodeURIComponent(AUTH)}&px=0` },
        AUTH.slice(12, 36)],
      [{ data: `<note>${CLIENT}</note>` }, CLIENT.slice(14, 38)],
      // Tách field mảnh ghép lại thành khóa nguyên vẹn.
      [{ parts: [AUTH.slice(0, 24), AUTH.slice(24)] },
        AUTH.slice(24, 40)],
      [{ note1: API.slice(0, 20), note2: API.slice(20) },
        API.slice(20, 36)],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  });

  it('nhắc tên tiền tố/thân ngắn/placeholder không chặn oan', () => {
    const benignCases: unknown[] = [
      // Nhắc tên định dạng không kèm vật liệu.
      { note: `chính sách cấm lưu ${HEAD}auth- và ${HEAD}api- limit=100` },
      { note: `${HEAD}client- là tiền tố OAuth client secret` },
      // Thân ngắn/thiếu đoạn bí mật/cắt cụt.
      { note: `${HEAD}auth-${synth(12, 71)}` },
      { note: `${HEAD}api-${synth(8, 73)}-${synth(10, 79)}` },
      { note: AUTH.slice(0, 24) },
      { note: LEGACY.slice(0, 28) },
      // Placeholder EXAMPLE/xxxx/lặp một ký tự.
      { note: `${HEAD}auth-EXAMPLE12345-${synth(24, 83)}` },
      { note: `${HEAD}api-${'x'.repeat(12)}-${'x'.repeat(24)}` },
      { note: `${HEAD}client-${'A'.repeat(12)}-${'B'.repeat(24)}` },
      // Đoạn bí mật toàn chữ thường không số (slug tài liệu).
      { note: `${HEAD}auth-documentation-overviewsection` },
      {
        keyType: 'auth',
        tailscaleEnabled: true,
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

    const hidden = hide({ note: AUTH, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden })))
      .not.toContain(AUTH.slice(12, 36));
    expect(hasNonNullSecretField({ meta: { note: API } })).toBe(true);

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
        meta: { note: AUTH },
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
          i === 99 ? { ...r, note: API } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Khóa ${AUTH}` }],
        total: 1,
        page: 1,
        records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(AUTH.slice(12, 36));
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: API } }],
          total: 1,
          page: 1,
          records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
