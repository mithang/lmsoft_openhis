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
 * mrqc vòng 84 S4 — họ token Pulumi trần: access token
 * Pulumi Cloud (cá nhân/tổ chức/nhóm cùng một định dạng)
 * mang tiền tố cố định pul- + đúng 40 ký tự hex thường theo
 * tài liệu hãng (tokenValue trả một lần, tiền tố pul-) và
 * chuẩn scanner công khai (Gitleaks/TruffleHog: pul- +
 * [0-9a-f]{40}), nhưng tiền tố này chưa có trong bảng token
 * vendor vòng 37 (HashiCorp Vault hvs./hvb. đã có ở bảng
 * đó) nên token nằm dưới khóa lành tính/giữa văn xuôi từng
 * lọt nguyên vẹn. Nay nhận diện theo tiền tố (kể cả viết
 * hoa) + thân hex từ 40 ký tự (hậu tố hex dính vẫn khóa)
 * + vật liệu thật (trộn số với chữ a-f, đủ ký tự phân biệt,
 * không placeholder/lặp một ký tự/chu kỳ ngắn), kể cả xuống
 * dòng thụt lề/nhóm khoảng trắng và hậu tố dính sau token,
 * rồi fail-closed mọi cửa (guard/strip/schema, JSON trùng
 * khóa/base64/một-nháy, YAML/query/XML, Map, tách field
 * mảnh). Nhắc tên tiền tố, thân ngắn dưới 40, thân chứa ký
 * tự ngoài hex, placeholder, mã công khai, metadata,
 * CCCD/GUID, GetAppToken Token JWT + MustChangePassword,
 * lưới người dùng limit=100, nhật ký lành tính và
 * []/0/null/false giữ nguyên. Fixture sinh tại chỗ: tiền
 * tố/thân ghép mảnh ngắn từ bảng ký tự tổng hợp, không
 * commit token dạng thật. Residual: token đổi định dạng
 * (thân ngắn hơn ngưỡng/charset khác), passphrase tự do.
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

// Thân hex tổng hợp xác định từ bảng ký tự ghép mảnh, không
// phải vật liệu token thật.
const HEX = ['0123456789', 'abcdef'].join('');
const synthHex = (length: number, seed: number) => {
  let state = seed;
  let out = '';
  for (let i = 0; i < length; i += 1) {
    state = (state * 1103515245 + 12345) % 2147483648;
    out += HEX[(state >> 16) % HEX.length];
  }
  return out;
};

// Tiền tố ghép mảnh ngắn; mọi loại token Pulumi cùng định dạng.
const head = () => ['p', 'u', 'l', '-'].join('');
const BODY = synthHex(40, 20270102);
const TOKEN = `${head()}${BODY}`;
const TOKEN2 = `${head()}${synthHex(40, 13579)}`;
const CAPS_PREFIX = TOKEN.slice(0, 4).toUpperCase() + TOKEN.slice(4);
const CAPS_BODY = `${head()}${BODY.toUpperCase()}`;
const WRAPPED = `${TOKEN.slice(0, 30)}\n  ${TOKEN.slice(30)}`;
const GROUPED = (TOKEN.match(/.{1,8}/g) ?? []).join(' ');

// [tên, giá trị, mảnh đặc trưng để kiểm strip]
const KEYS: Array<[string, string, string]> = [
  ['pulumi', TOKEN, TOKEN.slice(16, 40)],
  ['pulumi-2', TOKEN2, TOKEN2.slice(16, 40)],
  ['pulumi-caps-prefix', CAPS_PREFIX, TOKEN.slice(16, 40)],
  ['pulumi-caps-body', CAPS_BODY, CAPS_BODY.slice(16, 40)],
  ['pulumi-wrapped', WRAPPED, TOKEN.slice(30, 42)],
  ['pulumi-grouped', GROUPED, TOKEN.slice(24, 32)],
];

describe('mrqc r84 s4 — token Pulumi trần', () => {
  it('fixture đúng hình dạng họ token', () => {
    expect(BODY).toHaveLength(40);
    expect(/^[0-9a-f]+$/.test(BODY)).toBe(true);
    expect(/[0-9]/.test(BODY)).toBe(true);
    expect(/[a-f]/.test(BODY)).toBe(true);
    expect(new Set(BODY).size).toBeGreaterThanOrEqual(8);
  });

  it('token trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, value, fragment] of KEYS) {
      expectBlocked({ note: `trước ${value} sau` }, fragment);
      expectBlocked({ meta: { item: { value } } }, fragment);
      void name;
    }
    expectBlocked({ items: ['lành tính', { note: TOKEN }] },
      TOKEN.slice(16, 40));
    expectBlocked(
      { data: new Map<string, unknown>([['note', TOKEN2]]) },
      TOKEN2.slice(16, 40),
    );
    // Hậu tố dính sau token/ngoặc bao không che được thân.
    expectBlocked({ note: `${TOKEN}-extra` }, TOKEN.slice(16, 40));
    expectBlocked({ note: `(${TOKEN2}).` }, TOKEN2.slice(16, 40));
    // Hex dính thêm sau thân 40 vẫn khóa toàn đoạn hex.
    expectBlocked({ note: `${TOKEN}ab12` }, TOKEN.slice(16, 40));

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
      [{ data: JSON.stringify({ note: TOKEN }) },
        TOKEN.slice(16, 40)],
      // Khóa trùng: token trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(TOKEN)},"note":"lành tính"}` },
        TOKEN.slice(16, 40)],
      [{ data: `{"note":${JSON.stringify(TOKEN2)},"note":"lành tính"}` },
        TOKEN2.slice(16, 40)],
      [{ data: `{'note':'${TOKEN}','note':'lành tính'}` },
        TOKEN.slice(16, 40)],
      [{ data: b64(TOKEN) }, TOKEN.slice(16, 40)],
      [{ data: b64(JSON.stringify({ note: TOKEN2 })) },
        TOKEN2.slice(16, 40)],
      // YAML block scalar: thân token xuống dòng thụt lề.
      [{ data: 'note: |\n  ' + WRAPPED.replace('\n', '\n  ') +
        '\npx: 0\n' },
        TOKEN.slice(30, 42)],
      [{ data: `note=${encodeURIComponent(TOKEN)}&px=0` },
        TOKEN.slice(16, 40)],
      [{ data: `<note>${TOKEN2}</note>` }, TOKEN2.slice(16, 40)],
      // Tách field mảnh ghép lại thành token nguyên vẹn.
      [{ parts: [TOKEN.slice(0, 25), TOKEN.slice(25)] },
        TOKEN.slice(25, 41)],
      [{ note1: TOKEN2.slice(0, 25), note2: TOKEN2.slice(25) },
        TOKEN2.slice(25, 41)],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  });

  it('nhắc tên/thân ngắn/placeholder/mã công khai không chặn oan', () => {
    const benignCases: unknown[] = [
      // Nhắc tên định dạng không kèm vật liệu.
      { note: `chính sách cấm lưu ${head()} limit=100` },
      { note: `${head()} là tiền tố token Pulumi` },
      // Thân ngắn/cắt cụt dưới ngưỡng 40 hex.
      { note: `${head()}${synthHex(20, 111)}` },
      { note: TOKEN.slice(0, 30) },
      { note: `${head()}${synthHex(39, 222)}` },
      // Thân chứa ký tự ngoài hex là slug/mã định danh khác.
      { note: `${head()}${'ghijkmnpqrstuvwxyz'.repeat(3).slice(0, 40)}` },
      // Placeholder lặp một ký tự/chu kỳ ngắn/toàn số.
      { note: `${head()}${'a'.repeat(40)}` },
      { note: `${head()}${'0123456789abcdef'.repeat(3).slice(0, 40)}` },
      { note: `${head()}${'0123456789'.repeat(4)}` },
      // Mã công khai/metadata.
      { note: 'mã công khai K01 limit=100' },
      {
        keyType: 'pulumi',
        vendor: 'pulumi',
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
      .not.toContain(TOKEN.slice(16, 40));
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
    expect(grid.rows[0]?.description).not.toContain(TOKEN.slice(16, 40));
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
