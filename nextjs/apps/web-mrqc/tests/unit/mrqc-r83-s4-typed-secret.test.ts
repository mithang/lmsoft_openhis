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
 * mrqc vòng 83 S4 — họ token Doppler trần còn thiếu: bảng
 * vendor vòng 37 chỉ có một phần loại token (thiếu token cá
 * nhân và token định danh tài khoản dịch vụ qua OIDC) và
 * không nhận biến thể token dịch vụ kèm đoạn môi trường, nên
 * các dạng đó nằm dưới khóa lành tính/giữa văn xuôi từng lọt
 * nguyên vẹn. Nay nhận diện đủ họ loại đã xác minh theo tài
 * liệu định dạng token của hãng (thân ngẫu nhiên 40–44 ký tự
 * chữ-số; token dịch vụ có thể kèm đoạn môi trường) + vật
 * liệu thật (trộn hoa/thường/số, đủ ký tự phân biệt, không
 * placeholder/lặp một ký tự), kể cả xuống dòng thụt lề/nhóm
 * khoảng trắng và hậu tố dính sau token, rồi fail-closed mọi
 * cửa (guard/strip/schema, JSON trùng khóa/base64/một-nháy,
 * YAML/query/XML, Map, tách field mảnh). Nhắc tên tiền tố,
 * thân ngắn dưới ngưỡng, placeholder, slug toàn chữ thường,
 * mã công khai, metadata, CCCD/GUID, GetAppToken Token JWT +
 * MustChangePassword, lưới người dùng limit=100, nhật ký lành
 * tính và []/0/null/false giữ nguyên. Fixture sinh tại chỗ:
 * tiền tố/thân ghép mảnh ngắn từ bảng ký tự tổng hợp, không
 * commit token dạng thật. Residual: token đổi định dạng
 * (thân ngắn hơn ngưỡng/charset khác), loại token mới ngoài
 * họ đã xác minh, passphrase tự do.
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

// Tiền tố ghép mảnh ngắn theo từng loại token đã xác minh.
const head = (kind: string) => ['d', 'p', '.', kind, '.'].join('');
const BODY = synth(43, 20270102);
const PERSONAL = `${head('pt')}${BODY}`;
const IDENTITY = `${head('said')}${synth(43, 13579)}`;
const SERVICE_ENV = `${head('st')}${['d', 'ev'].join('')}.${synth(43, 24680)}`;
const SERVICE = `${head('st')}${synth(43, 11223)}`;
const ACCOUNT = `${head('sa')}${synth(43, 44556)}`;
const CLI = `${head('ct')}${synth(43, 77889)}`;
const SCIM = `${head('scim')}${synth(43, 99001)}`;
const AUDIT = `${head('audit')}${synth(43, 33445)}`;
const CAPS = PERSONAL.slice(0, 6).toUpperCase() + PERSONAL.slice(6);
const WRAPPED = `${PERSONAL.slice(0, 30)}\n  ${PERSONAL.slice(30)}`;
const GROUPED = (PERSONAL.match(/.{1,8}/g) ?? []).join(' ');

// [tên, giá trị, mảnh đặc trưng để kiểm strip]
const KEYS: Array<[string, string, string]> = [
  ['doppler-personal', PERSONAL, PERSONAL.slice(20, 44)],
  ['doppler-identity', IDENTITY, IDENTITY.slice(24, 48)],
  ['doppler-service-env', SERVICE_ENV, SERVICE_ENV.slice(24, 48)],
  ['doppler-service', SERVICE, SERVICE.slice(20, 44)],
  ['doppler-account', ACCOUNT, ACCOUNT.slice(20, 44)],
  ['doppler-cli', CLI, CLI.slice(20, 44)],
  ['doppler-scim', SCIM, SCIM.slice(24, 48)],
  ['doppler-audit', AUDIT, AUDIT.slice(25, 49)],
  ['doppler-caps-prefix', CAPS, PERSONAL.slice(20, 44)],
  ['doppler-wrapped', WRAPPED, PERSONAL.slice(30, 46)],
  ['doppler-grouped', GROUPED, PERSONAL.slice(32, 40)],
];

describe('mrqc r83 s4 — token Doppler trần (đủ họ loại)', () => {
  it('fixture đúng hình dạng họ token', () => {
    expect(BODY).toHaveLength(43);
    expect(/^[A-Za-z0-9]+$/.test(BODY)).toBe(true);
    expect(/[A-Z]/.test(BODY)).toBe(true);
    expect(/[a-z]/.test(BODY)).toBe(true);
    expect(/[0-9]/.test(BODY)).toBe(true);
    expect(new Set(BODY).size).toBeGreaterThanOrEqual(10);
  });

  it('mọi loại token trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, value, fragment] of KEYS) {
      expectBlocked({ note: `trước ${value} sau` }, fragment);
      expectBlocked({ meta: { item: { value } } }, fragment);
      void name;
    }
    expectBlocked({ items: ['lành tính', { note: PERSONAL }] },
      PERSONAL.slice(20, 44));
    expectBlocked(
      { data: new Map<string, unknown>([['note', IDENTITY]]) },
      IDENTITY.slice(24, 48),
    );
    // Hậu tố dính sau token/ngoặc bao không che được thân.
    expectBlocked({ note: `${PERSONAL}-extra` }, PERSONAL.slice(20, 44));
    expectBlocked({ note: `(${IDENTITY}).` }, IDENTITY.slice(24, 48));
    expectBlocked(
      { note: `${SERVICE_ENV}.extra` },
      SERVICE_ENV.slice(24, 48),
    );

    // Strip chỉ thay đoạn token, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${PERSONAL} sau limit=100`,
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
        Id: 1, Name: 'A', data: { note: PERSONAL },
      }).success,
    ).toBe(false);
  });

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML/tách mảnh bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: PERSONAL }) },
        PERSONAL.slice(20, 44)],
      // Khóa trùng: token trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(PERSONAL)},"note":"lành tính"}` },
        PERSONAL.slice(20, 44)],
      [{ data: `{"note":${JSON.stringify(IDENTITY)},"note":"lành tính"}` },
        IDENTITY.slice(24, 48)],
      [{ data: `{'note':'${SERVICE_ENV}','note':'lành tính'}` },
        SERVICE_ENV.slice(24, 48)],
      [{ data: b64(PERSONAL) }, PERSONAL.slice(20, 44)],
      [{ data: b64(JSON.stringify({ note: IDENTITY })) },
        IDENTITY.slice(24, 48)],
      // YAML block scalar: thân token xuống dòng thụt lề.
      [{ data: 'note: |\n  ' + WRAPPED.replace('\n', '\n  ') +
        '\npx: 0\n' },
        PERSONAL.slice(30, 46)],
      [{ data: `note=${encodeURIComponent(PERSONAL)}&px=0` },
        PERSONAL.slice(20, 44)],
      [{ data: `<note>${IDENTITY}</note>` }, IDENTITY.slice(24, 48)],
      // Tách field mảnh ghép lại thành token nguyên vẹn.
      [{ parts: [PERSONAL.slice(0, 25), PERSONAL.slice(25)] },
        PERSONAL.slice(25, 45)],
      [{ note1: IDENTITY.slice(0, 25), note2: IDENTITY.slice(25) },
        IDENTITY.slice(25, 45)],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  });

  it('nhắc tên/thân ngắn/placeholder/mã công khai không chặn oan', () => {
    const benignCases: unknown[] = [
      // Nhắc tên định dạng không kèm vật liệu.
      { note: `chính sách cấm lưu ${head('pt')} limit=100` },
      { note: `${head('said')} là tiền tố token định danh` },
      { note: `token dịch vụ ${head('st')}dev. cho môi trường dev` },
      // Thân ngắn/cắt cụt dưới ngưỡng 40.
      { note: `${head('pt')}${synth(20, 111)}` },
      { note: PERSONAL.slice(0, 30) },
      { note: `${head('said')}${synth(39, 222)}` },
      // Placeholder EXAMPLE/lặp một ký tự/slug toàn chữ thường.
      { note: `${head('pt')}EXAMPLE${synth(36, 333)}` },
      { note: `${head('pt')}${'x'.repeat(43)}` },
      { note: `${head('said')}${'abcdefgh'.repeat(6)}` },
      // Loại ngoài họ đã xác minh và mã công khai.
      { note: `${head('xx')}${BODY}` },
      { note: 'mã công khai K01 limit=100' },
      {
        keyType: 'doppler',
        vendor: 'doppler',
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

    const hidden = hide({ note: PERSONAL, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden })))
      .not.toContain(PERSONAL.slice(20, 44));
    expect(hasNonNullSecretField({ meta: { note: PERSONAL } })).toBe(true);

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
        meta: { note: PERSONAL },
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
          i === 99 ? { ...r, note: PERSONAL } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Token ${PERSONAL}` }],
        total: 1,
        page: 1,
        records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(PERSONAL.slice(20, 44));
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: PERSONAL } }],
          total: 1,
          page: 1,
          records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
