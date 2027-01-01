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
 * mrqc vòng 47 S4 — họ khóa khôi phục in giấy dạng nhóm ký tự
 * có cấu trúc kiểm chứng được, nằm dưới khóa lành tính/giữa văn
 * xuôi từng lọt nguyên vẹn vì không kèm tên credential:
 * BitLocker numerical password (48 số, 8 nhóm 6 số, mỗi nhóm là
 * giá trị 16-bit × 11 nên chia hết cho 11 và ≤ 720885; ngăn
 * cách gạch ngang/khoảng trắng/xuống dòng hoặc liền 48 số) và
 * 1Password Secret Key (A3 + mã tài khoản 6 ký tự + phần bí mật
 * 26 ký tự thuộc bảng 31 ký tự loại 0/1/I/O/U, nhóm 6-5-5-5-5
 * hoặc 11-5-5-5, hoặc liền 34 ký tự). Nay nhận diện theo đúng
 * cấu trúc/checksum từng họ rồi fail-closed mọi cửa (guard/
 * strip/schema, JSON trùng khóa/base64/một-nháy, YAML block/
 * query/XML, Map/prototype/function, Proxy giấu note). Recovery
 * Key ID dạng GUID, nhóm sai checksum/vượt bound/7 nhóm, phần
 * bí mật chứa ký tự ngoài bảng, placeholder toàn X/EXAMPLE/
 * toàn 0/một nhóm lặp, nhắc tên định dạng, metadata,
 * GetAppToken Token JWT, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên. Fixture sinh tại
 * chỗ từ mảnh ≤11 ký tự + số tổng hợp, không dùng khóa dạng
 * thật. Residual: FileVault 6×4/Apple Account 7×4 (mơ hồ
 * serial/license cùng hình), mnemonic BIP39 trần, khóa hex trần
 * mơ hồ, WireGuard trần, KDB 1.x, BKS/UBER, Bitwarden type
 * 0/3/4, Salted stream-cipher, os_crypt plaintext dưới 8 byte,
 * bech32 checksum sai/cắt cụt và số Unicode toàn chiều rộng là
 * họ khác, chưa đóng.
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

// Số tổng hợp xác định, không phải vật liệu khóa thật.
const synth = (length: number, seed: number) =>
  Array.from({ length }, (_, i) => (seed + i * 37 + i * i * 3) % 256);

// --- BitLocker: 8 giá trị 16-bit × 11, đệm 0 thành 6 số ------
const blGroups = (values: number[]) =>
  values.map((value) => String(value * 11).padStart(6, '0'));
const BL_VALUES = [4660, ...synth(7, 41).map((n) => n * 251 + 17)];
const BL_GROUPS = blGroups(BL_VALUES);
const BL_HYPHEN = BL_GROUPS.join('-');
const BL_SPACE = BL_GROUPS.join(' ');
const BL_CONTIGUOUS = BL_GROUPS.join('');
const BL_WRAPPED =
  BL_GROUPS.slice(0, 4).join('-') + '\n  ' + BL_GROUPS.slice(4).join('-');
const BL_ENDASH = BL_GROUPS.join('–');
const BL_MIXED = BL_GROUPS.reduce(
  (acc, group, i) => (i === 0 ? group : acc + (i % 2 ? '-' : ' ') + group),
  '',
);
// 9 nhóm hợp lệ liên tiếp: cửa sổ 8 nhóm đầu vẫn là khóa.
const BL_NINE = [...BL_GROUPS, blGroups([31337])[0]].join('-');
// Hai khóa liền nhau không ngăn cách (96 số).
const BL_TWO =
  BL_CONTIGUOUS + blGroups(synth(8, 97).map((n) => n * 241 + 29)).join('');

// --- 1Password Secret Key: A3 + tài khoản 6 + bí mật 26 -------
const OP_ALPHABET = ['23456789', 'ABCDEFGH', 'JKLMN', 'PQRST', 'VWXYZ'].join('');
const opSecret = (seed: number) =>
  synth(26, seed)
    .map((n) => OP_ALPHABET[n % OP_ALPHABET.length])
    .join('');
const OP_ACCOUNT = ['K7QX', '2M'].join('');
const OP_SECRET = opSecret(53);
const OP_HEAD = ['A', '3'].join('') + '-' + OP_ACCOUNT;
const OP_GROUPED =
  OP_HEAD +
  '-' +
  [
    OP_SECRET.slice(0, 6),
    OP_SECRET.slice(6, 11),
    OP_SECRET.slice(11, 16),
    OP_SECRET.slice(16, 21),
    OP_SECRET.slice(21, 26),
  ].join('-');
const OP_GROUPED11 =
  OP_HEAD +
  '-' +
  [
    OP_SECRET.slice(0, 11),
    OP_SECRET.slice(11, 16),
    OP_SECRET.slice(16, 21),
    OP_SECRET.slice(21, 26),
  ].join('-');
const OP_CONTIGUOUS = ['A', '3'].join('') + OP_ACCOUNT + OP_SECRET;
const OP_SPACE = OP_GROUPED.replace(/-/g, ' ');
const OP_LOWER = OP_GROUPED.toLowerCase();

// [tên, giá trị, mảnh đặc trưng để kiểm strip]
const KEYS: Array<[string, string, string]> = [
  ['bitlocker-hyphen', BL_HYPHEN, BL_GROUPS.slice(0, 2).join('-')],
  ['bitlocker-space', BL_SPACE, BL_GROUPS.slice(0, 2).join(' ')],
  ['bitlocker-contiguous', BL_CONTIGUOUS, BL_CONTIGUOUS.slice(0, 24)],
  ['bitlocker-wrapped', BL_WRAPPED, BL_GROUPS.slice(4, 6).join('-')],
  ['bitlocker-endash', BL_ENDASH, BL_GROUPS.slice(0, 2).join('–')],
  ['bitlocker-mixed', BL_MIXED, BL_GROUPS.slice(0, 2).join('-')],
  ['bitlocker-nine-groups', BL_NINE, BL_GROUPS.slice(0, 2).join('-')],
  ['bitlocker-two-contiguous', BL_TWO, BL_CONTIGUOUS.slice(0, 24)],
  ['1password-grouped', OP_GROUPED, OP_SECRET.slice(0, 11)],
  ['1password-grouped11', OP_GROUPED11, OP_SECRET.slice(0, 11)],
  ['1password-contiguous', OP_CONTIGUOUS, OP_SECRET.slice(0, 11)],
  ['1password-space', OP_SPACE, OP_SECRET.slice(0, 6)],
  ['1password-lower', OP_LOWER, OP_SECRET.slice(0, 11).toLowerCase()],
];

describe('mrqc r47 s4 — khóa khôi phục BitLocker/1Password trần', () => {
  it('fixture đúng hình dạng từng họ', () => {
    expect(BL_GROUPS).toHaveLength(8);
    for (const group of BL_GROUPS) {
      expect(group).toMatch(/^\d{6}$/);
      expect(Number(group) % 11).toBe(0);
      expect(Number(group)).toBeLessThanOrEqual(720885);
    }
    expect(BL_GROUPS[0].startsWith('0')).toBe(true);
    expect(BL_CONTIGUOUS).toHaveLength(48);
    expect(OP_ALPHABET).toHaveLength(31);
    expect(OP_SECRET).toHaveLength(26);
    expect(new Set(OP_SECRET).size).toBeGreaterThanOrEqual(8);
    expect(OP_GROUPED.replace(/-/g, '')).toHaveLength(34);
    expect(OP_CONTIGUOUS).toHaveLength(34);
  });

  it('mọi dạng khóa trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, value, fragment] of KEYS) {
      expectBlocked({ note: `trước ${value} sau` }, fragment);
      expectBlocked({ meta: { item: { value } } }, fragment);
      void name;
    }
    expectBlocked({ items: ['lành tính', { note: BL_HYPHEN }] },
      BL_GROUPS.slice(0, 2).join('-'));
    expectBlocked(
      { data: new Map<string, unknown>([['note', OP_GROUPED]]) },
      OP_SECRET.slice(0, 11),
    );
    expectBlocked(
      Object.assign(Object.create({ note: BL_SPACE }), { px: 0 }),
      BL_GROUPS.slice(0, 2).join(' '),
    );
    const fn = Object.assign(() => null, { note: OP_CONTIGUOUS });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn })))
      .not.toContain(OP_SECRET.slice(0, 11));

    // Strip chỉ thay đoạn khóa, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${BL_HYPHEN} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước null sau limit=100',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      stripPayload({ note: `đầu\n${BL_WRAPPED}\ncuối limit=100` }).note,
    ).toBe('đầu\nnull\ncuối limit=100');
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: OP_GROUPED },
      }).success,
    ).toBe(false);
  });

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: BL_HYPHEN }) },
        BL_GROUPS.slice(0, 2).join('-')],
      // Khóa trùng: khóa khôi phục trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(OP_GROUPED)},"note":"lành tính"}` },
        OP_SECRET.slice(0, 11)],
      [{ data: `{"note":"${BL_CONTIGUOUS}","note":"lành tính"}` },
        BL_CONTIGUOUS.slice(0, 24)],
      [{ data: `{'note':'${BL_SPACE}','note':'lành tính'}` },
        BL_GROUPS.slice(0, 2).join(' ')],
      [{ data: b64(BL_CONTIGUOUS) }, BL_CONTIGUOUS.slice(0, 24)],
      [{ data: b64(JSON.stringify({ note: OP_GROUPED11 })) },
        OP_SECRET.slice(0, 11)],
      // YAML block scalar: thân khóa xuống dòng thụt lề hai khoảng trắng.
      [{ data: 'note: |\n  ' + BL_WRAPPED.replace('\n', '\n  ') +
        '\npx: 0\n' },
        BL_GROUPS.slice(4, 6).join('-')],
      [{ data: `note=${encodeURIComponent(BL_HYPHEN)}&px=0` },
        BL_GROUPS.slice(0, 2).join('-')],
      [{ data: `<note>${OP_GROUPED}</note>` }, OP_SECRET.slice(0, 11)],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  });

  it('ID/checksum sai/placeholder/metadata không chặn oan', () => {
    const flipUnit = (group: string) =>
      group.slice(0, 5) + String((Number(group[5]) + 1) % 10);
    const withGroup = (index: number, group: string) =>
      BL_GROUPS.map((g, i) => (i === index ? group : g)).join('-');
    const opWithSecret = (secret: string) =>
      OP_HEAD +
      '-' +
      [
        secret.slice(0, 6),
        secret.slice(6, 11),
        secret.slice(11, 16),
        secret.slice(16, 21),
        secret.slice(21, 26),
      ].join('-');
    const keyId = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6']
      .join('-');
    const benignCases: unknown[] = [
      // Recovery Key ID dạng GUID là định danh công khai.
      { note: `Recovery Key ID ${keyId} limit=100` },
      { note: `mã máy ${keyId.slice(0, 8)} đã escrow` },
      // Nhắc tên định dạng không kèm vật liệu.
      { note: 'BitLocker gồm 8 nhóm 6 số, Secret Key bắt đầu A3- limit=100' },
      { note: `đầu mã tài khoản ${OP_HEAD} là phần không bí mật` },
      // BitLocker sai checksum một nhóm / vượt bound 720885.
      { note: withGroup(3, flipUnit(BL_GROUPS[3])) },
      { note: withGroup(0, '720896') },
      { note: withGroup(7, '999999') },
      // Chỉ 7 nhóm, dãy số tuần tự, placeholder.
      { note: BL_GROUPS.slice(0, 7).join('-') },
      {
        note: ['123456', '234567', '345678', '456789',
          '567890', '678901', '789012', '890123'].join('-'),
      },
      { note: new Array(8).fill('xxxxxx').join('-') },
      { note: new Array(8).fill('000000').join('-') },
      { note: new Array(8).fill(BL_GROUPS[1]).join('-') },
      { note: '0'.repeat(48) },
      // 1Password: ký tự ngoài bảng 31, placeholder, sai độ dài.
      { note: opWithSecret('0' + OP_SECRET.slice(1)) },
      { note: opWithSecret(OP_SECRET.slice(0, 5) + 'I' + OP_SECRET.slice(6)) },
      { note: opWithSecret(OP_SECRET.slice(0, 9) + 'O' + OP_SECRET.slice(10)) },
      { note: opWithSecret('X'.repeat(26)) },
      { note: opWithSecret(['EXAMPLE', OP_SECRET.slice(7)].join('')) },
      { note: OP_GROUPED.slice(0, -1) },
      { note: OP_GROUPED + '7' },
      {
        recoveryKeyLength: 48,
        bitlockerEnabled: true,
        px: 0, flag: false, empty: [], nothing: null,
      },
      { data: '2027-01-01T08:00:00 INFO GetAppToken thành công px=0 limit=100' },
      {
        id: keyId,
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

    const hidden = hide({ note: BL_HYPHEN, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden })))
      .not.toContain(BL_GROUPS.slice(0, 2).join('-'));
    expect(hasNonNullSecretField({ meta: { note: OP_GROUPED } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: BL_HYPHEN },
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
          i === 99 ? { ...r, note: OP_GROUPED } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Khóa ${BL_HYPHEN}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description)
      .not.toContain(BL_GROUPS.slice(0, 2).join('-'));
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: OP_GROUPED } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
