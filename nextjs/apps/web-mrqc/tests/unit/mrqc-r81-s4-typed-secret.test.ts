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
 * mrqc vòng 81 S4 — họ khóa Airtable trần chưa bao phủ:
 * personal access token (tiền tố pat + đoạn định danh 14 ký
 * tự + dấu chấm + đoạn bí mật 64 ký tự) và API key legacy
 * (tiền tố key + đúng 14 ký tự trộn hoa/thường/số) nằm dưới
 * khóa lành tính/giữa văn xuôi từng lọt nguyên vẹn vì không
 * kèm tên credential và tiền tố này chưa có trong bảng token
 * vendor vòng 37 (bảng đó chỉ có dạng key- hex của hãng
 * khác). Nay nhận diện theo tiền tố + đúng cấu trúc đoạn +
 * vật liệu thật (trộn chữ/số, đủ ký tự phân biệt, không
 * placeholder/lặp một ký tự), kể cả tiền tố viết hoa, xuống
 * dòng thụt lề/nhóm khoảng trắng và hậu tố gạch nối dính sau
 * khóa, rồi fail-closed mọi cửa (guard/strip/schema, JSON
 * trùng khóa/base64/một-nháy, YAML/query/XML, Map, tách
 * field mảnh). Mã định danh công khai cùng hình dạng khác
 * tiền tố (app/tbl/viw + 14 ký tự), nhắc tên tiền tố, thân
 * ngắn/thiếu đoạn bí mật, placeholder EXAMPLE/xxxx/lặp một
 * ký tự, đoạn legacy toàn chữ thường không số, từ thường
 * bắt đầu bằng pat/key, metadata, CCCD/GUID, GetAppToken
 * Token JWT + MustChangePassword, lưới người dùng limit=100,
 * nhật ký lành tính và []/0/null/false giữ nguyên. Fixture
 * sinh tại chỗ: tiền tố/thân ghép mảnh ngắn từ bảng ký tự
 * tổng hợp, không commit khóa dạng thật. Residual: token
 * Airtable đổi định dạng ngoài hai dạng trên, đoạn bí mật
 * ngắn hơn 64 ký tự, passphrase tự do.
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
const HEX = ['01234567', '89abcdef'].join('');
const synthHex = (length: number, seed: number) => {
  let state = seed;
  let out = '';
  for (let i = 0; i < length; i += 1) {
    state = (state * 1103515245 + 12345) % 2147483648;
    out += HEX[(state >> 16) % 16];
  }
  return out;
};

// Tiền tố ghép mảnh ngắn.
const PAT_HEAD = ['p', 'at'].join('');
const KEY_HEAD = ['k', 'ey'].join('');
const PAT = `${PAT_HEAD}${synth(14, 11)}.${synthHex(64, 987654321)}`;
const LEGACY = `${KEY_HEAD}${synth(14, 1)}`;
const CAPS = PAT_HEAD.toUpperCase() + PAT.slice(PAT_HEAD.length);
const WRAPPED = `${PAT.slice(0, 30)}\n  ${PAT.slice(30)}`;
const GROUPED = (PAT.match(/.{1,8}/g) ?? []).join(' ');

// [tên, giá trị, mảnh đặc trưng để kiểm strip]
const KEYS: Array<[string, string, string]> = [
  ['airtable-pat', PAT, PAT.slice(18, 42)],
  ['airtable-legacy', LEGACY, LEGACY.slice(3, 17)],
  ['airtable-caps', CAPS, PAT.slice(18, 42)],
  ['airtable-wrapped', WRAPPED, PAT.slice(30, 46)],
  ['airtable-grouped', GROUPED, PAT.slice(24, 32)],
];

describe('mrqc r81 s4 — khóa Airtable trần (PAT/legacy)', () => {
  it('fixture đúng hình dạng từng họ', () => {
    expect(PAT.startsWith(PAT_HEAD)).toBe(true);
    expect(PAT.split('.')).toHaveLength(2);
    expect(PAT.split('.')[0]).toHaveLength(17);
    expect(PAT.split('.')[1]).toHaveLength(64);
    expect(LEGACY).toHaveLength(17);
    expect(/[A-Z]/.test(LEGACY.slice(3))).toBe(true);
    expect(/[a-z]/.test(LEGACY.slice(3))).toBe(true);
    expect(/[0-9]/.test(LEGACY.slice(3))).toBe(true);
  });

  it('mọi họ khóa trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, value, fragment] of KEYS) {
      expectBlocked({ note: `trước ${value} sau` }, fragment);
      expectBlocked({ meta: { item: { value } } }, fragment);
      void name;
    }
    expectBlocked({ items: ['lành tính', { note: PAT }] },
      PAT.slice(18, 42));
    expectBlocked(
      { data: new Map<string, unknown>([['note', LEGACY]]) },
      LEGACY.slice(3, 17),
    );
    // Hậu tố gạch nối dính sau khóa không che được đoạn bí mật.
    expectBlocked({ note: `${PAT}-extra` }, PAT.slice(18, 42));
    expectBlocked({ note: `${LEGACY}-extra` }, LEGACY.slice(3, 17));

    // Strip chỉ thay đoạn khóa, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${PAT} sau limit=100`,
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
        Id: 1, Name: 'A', data: { note: LEGACY },
      }).success,
    ).toBe(false);
  });

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML/tách mảnh bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: PAT }) }, PAT.slice(18, 42)],
      // Khóa trùng: khóa bí mật trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(LEGACY)},"note":"lành tính"}` },
        LEGACY.slice(3, 17)],
      [{ data: `{"note":"${PAT}","note":"lành tính"}` },
        PAT.slice(18, 42)],
      [{ data: `{'note':'${LEGACY}','note':'lành tính'}` },
        LEGACY.slice(3, 17)],
      [{ data: b64(CAPS) }, PAT.slice(18, 42)],
      [{ data: b64(JSON.stringify({ note: PAT })) },
        PAT.slice(18, 42)],
      // YAML block scalar: thân khóa xuống dòng thụt lề hai khoảng trắng.
      [{ data: 'note: |\n  ' + WRAPPED.replace('\n', '\n  ') +
        '\npx: 0\n' },
        PAT.slice(30, 46)],
      [{ data: `note=${encodeURIComponent(PAT)}&px=0` },
        PAT.slice(18, 42)],
      [{ data: `<note>${LEGACY}</note>` }, LEGACY.slice(3, 17)],
      // Tách field mảnh ghép lại thành khóa nguyên vẹn.
      [{ parts: [PAT.slice(0, 40), PAT.slice(40)] },
        PAT.slice(40, 56)],
      [{ note1: LEGACY.slice(0, 9), note2: LEGACY.slice(9) },
        LEGACY.slice(9, 17)],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  });

  it('mã công khai/nhắc tên/thân ngắn/placeholder không chặn oan', () => {
    const benignCases: unknown[] = [
      // Mã định danh công khai cùng hình dạng, khác tiền tố.
      { note: `base app${synth(14, 71)} bảng tbl${synth(14, 73)}` },
      { note: `view viw${synth(14, 79)} limit=100` },
      // Nhắc tên định dạng không kèm vật liệu.
      { note: `chính sách cấm lưu ${PAT_HEAD} và ${KEY_HEAD} limit=100` },
      { note: `${PAT_HEAD} là tiền tố personal access token` },
      // Thân ngắn/thiếu đoạn bí mật/cắt cụt.
      { note: `${PAT_HEAD}${synth(14, 83)}` },
      { note: `${PAT_HEAD}${synth(14, 89)}.${synthHex(32, 12345)}` },
      { note: PAT.slice(0, 40) },
      { note: `${KEY_HEAD}${synth(10, 97)}` },
      // Placeholder EXAMPLE/xxxx/lặp một ký tự.
      { note: `${PAT_HEAD}EXAMPLE1234567.${synthHex(64, 6789)}` },
      { note: `${PAT_HEAD}${'x'.repeat(14)}.${'x'.repeat(64)}` },
      { note: `${PAT_HEAD}${synth(14, 101)}.${'a'.repeat(64)}` },
      // Đoạn legacy toàn chữ thường không số (slug tài liệu)
      // và từ thường bắt đầu bằng pat/key.
      { note: `${KEY_HEAD}abcdefghijklmn` },
      { note: 'patient keyboard pathology keystone limit=100' },
      {
        keyType: 'pat',
        airtableEnabled: true,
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

    const hidden = hide({ note: PAT, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden })))
      .not.toContain(PAT.slice(18, 42));
    expect(hasNonNullSecretField({ meta: { note: LEGACY } })).toBe(true);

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
        meta: { note: PAT },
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
          i === 99 ? { ...r, note: LEGACY } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Khóa ${PAT}` }],
        total: 1,
        page: 1,
        records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(PAT.slice(18, 42));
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: LEGACY } }],
          total: 1,
          page: 1,
          records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
