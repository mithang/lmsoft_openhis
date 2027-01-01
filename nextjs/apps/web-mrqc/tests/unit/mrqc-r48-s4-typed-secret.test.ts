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
 * mrqc vòng 48 S4 — họ số thẻ thanh toán trần (PAN) có cấu
 * trúc kiểm chứng được, nằm dưới khóa lành tính/giữa văn xuôi
 * từng lọt nguyên vẹn vì không kèm tên credential: 13–19 số,
 * dải IIN theo đúng độ dài từng hãng (Visa 4; Mastercard
 * 51–55/2221–2720; Amex 34/37; Diners 300–305/36/38/39; JCB
 * 2131/1800/3528–3589; Discover 6011/622126–622925/644–649/65;
 * UnionPay 62; Mir 2200–2204; Maestro; Troy 9792; Napas 9704
 * trong nước) + checksum Luhn, dạng liền, nhóm 4-4-4-4/
 * 4-6-5/4-6-4/4-4-4-1/4-4-4-4-1..3 ngăn khoảng trắng (kể cả
 * NBSP)/gạch ngang/en-dash/xuống dòng thụt lề, cửa sổ trong dãy
 * nhóm dài hơn và hai thẻ liền nhau không ngăn cách. Nay nhận
 * diện theo IIN + Luhn rồi fail-closed mọi cửa (guard/strip/
 * schema, JSON trùng khóa/base64/một-nháy, YAML block/query/
 * XML, Map/prototype/function, Proxy giấu note). Sai Luhn, IIN
 * lạ, độ dài 12/20, placeholder ít chữ số phân biệt (thẻ test
 * công khai), số che một phần, GUID/CCCD/điện thoại/ngày,
 * metadata, GetAppToken Token JWT, lưới người dùng limit=100,
 * nhật ký lành tính và []/0/null/false giữ nguyên. Fixture sinh
 * tại chỗ từ mảnh IIN ≤4 ký tự + số tổng hợp + số kiểm Luhn
 * tính tại chỗ, không dùng số thẻ dạng thật. Residual: PAN
 * nhóm dấu chấm/phẩy, số Unicode toàn chiều rộng, PAN cắt cụt/
 * che một phần (không còn là vật liệu đầy đủ), mnemonic BIP39,
 * khóa hex trần mơ hồ, WireGuard trần, KDB 1.x, BKS/UBER,
 * Bitwarden type 0/3/4, Salted stream-cipher, os_crypt
 * plaintext dưới 8 byte và bech32 checksum sai/cắt cụt là họ
 * khác, chưa đóng.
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

// Số tổng hợp xác định (LCG), không phải vật liệu thẻ thật.
const synth = (length: number, seed: number) => {
  let state = seed * 2654435761 % 2147483648;
  return Array.from({ length }, () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return Math.floor(state / 65536) % 10;
  }).join('');
};

// Ghép IIN (mảnh ≤4 ký tự) + thân tổng hợp + số kiểm Luhn.
function pan(iin: string, totalLength: number, seed: number): string {
  const body = iin + synth(totalLength - iin.length - 1, seed);
  let sum = 0;
  for (let i = 0; i < body.length; i += 1) {
    let digit = Number(body[body.length - 1 - i]);
    if (i % 2 === 0) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return body + String((10 - (sum % 10)) % 10);
}

const luhnValid = (digits: string) => {
  let sum = 0;
  for (let i = 0; i < digits.length; i += 1) {
    let digit = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
};

const group4 = (digits: string, separator = ' ') =>
  digits.match(/.{1,4}/g)?.join(separator) ?? digits;

// [tên, giá trị, mảnh đặc trưng để kiểm strip]
const VISA16 = pan('4', 16, 7);
const MC16 = pan('55', 16, 19);
const CARDS: Array<[string, string, string]> = [
  ['visa16-space', group4(VISA16), VISA16.slice(0, 8)],
  ['visa16-hyphen', group4(VISA16, '-'), VISA16.slice(0, 4) + '-' + VISA16.slice(4, 8)],
  ['visa16-contiguous', VISA16, VISA16.slice(0, 12)],
  ['visa16-nbsp', group4(VISA16, '\u00A0'), VISA16.slice(0, 4)],
  ['visa16-endash', group4(VISA16, '–'), VISA16.slice(0, 4)],
  [
    'visa16-wrapped',
    group4(VISA16.slice(0, 8)) + '\n  ' + group4(VISA16.slice(8)),
    VISA16.slice(8, 12),
  ],
  // Dãy 5 nhóm: cửa sổ 4 nhóm đầu vẫn là thẻ (kèm nhóm thừa sau).
  ['visa16-extra-group', group4(VISA16) + ' 1228', VISA16.slice(0, 8)],
  ['visa13', group4(pan('4', 13, 11)), pan('4', 13, 11).slice(0, 8)],
  ['visa19', group4(pan('4', 19, 13)), pan('4', 19, 13).slice(0, 8)],
  ['mastercard-55', group4(MC16), MC16.slice(0, 8)],
  ['mastercard-2series', pan('2223', 16, 23), pan('2223', 16, 23).slice(0, 12)],
  [
    'amex-465',
    (() => {
      const digits = pan('37', 15, 29);
      return [digits.slice(0, 4), digits.slice(4, 10), digits.slice(10)].join(' ');
    })(),
    pan('37', 15, 29).slice(0, 10),
  ],
  [
    'diners-464',
    (() => {
      const digits = pan('300', 14, 31);
      return [digits.slice(0, 4), digits.slice(4, 10), digits.slice(10)].join('-');
    })(),
    pan('300', 14, 31).slice(0, 10),
  ],
  ['discover-6011', group4(pan('6011', 16, 37)), pan('6011', 16, 37).slice(0, 8)],
  ['jcb-35', group4(pan('3530', 16, 41)), pan('3530', 16, 41).slice(0, 8)],
  ['unionpay-62-19', group4(pan('62', 19, 43)), pan('62', 19, 43).slice(0, 8)],
  ['mir-2200', pan('2200', 16, 47), pan('2200', 16, 47).slice(0, 12)],
  ['maestro-6759', group4(pan('6759', 16, 53)), pan('6759', 16, 53).slice(0, 8)],
  ['napas-9704', group4(pan('9704', 16, 59)), pan('9704', 16, 59).slice(0, 8)],
  // Hai thẻ liền nhau không ngăn cách (32 số, phân hoạch toàn dãy).
  ['two-contiguous', VISA16 + MC16, VISA16.slice(0, 12)],
];

describe('mrqc r48 s4 — số thẻ thanh toán (PAN) trần', () => {
  it('fixture đúng hình dạng từng họ', () => {
    for (const [name, value] of CARDS) {
      const digits = value.replace(/\D/g, '');
      void name;
      if (digits.length <= 19) {
        expect(luhnValid(digits), name).toBe(true);
        expect(new Set(digits).size, name).toBeGreaterThanOrEqual(4);
      }
    }
    expect(VISA16).toHaveLength(16);
    expect(VISA16.startsWith('4')).toBe(true);
    expect((VISA16 + MC16)).toHaveLength(32);
  });

  it('mọi dạng thẻ trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, value, fragment] of CARDS) {
      expectBlocked({ note: `trước ${value} sau` }, fragment);
      expectBlocked({ meta: { item: { value } } }, fragment);
      void name;
    }
    expectBlocked(
      { items: ['lành tính', { note: group4(VISA16) }] },
      VISA16.slice(0, 8),
    );
    expectBlocked(
      { data: new Map<string, unknown>([['note', group4(MC16)]]) },
      MC16.slice(0, 8),
    );
    expectBlocked(
      Object.assign(Object.create({ note: VISA16 }), { px: 0 }),
      VISA16.slice(0, 12),
    );
    const fn = Object.assign(() => null, { note: group4(VISA16, '-') });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn })))
      .not.toContain(VISA16.slice(0, 4));

    // Strip chỉ thay đoạn thẻ, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${group4(VISA16)} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước null sau limit=100',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: group4(MC16) },
      }).success,
    ).toBe(false);
  });

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const grouped = group4(VISA16);
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: grouped }) }, VISA16.slice(0, 8)],
      // Khóa trùng: thẻ trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(grouped)},"note":"lành tính"}` },
        VISA16.slice(0, 8)],
      [{ data: `{"note":"${MC16}","note":"lành tính"}` }, MC16.slice(0, 12)],
      [{ data: `{'note':'${grouped}','note':'lành tính'}` }, VISA16.slice(0, 8)],
      [{ data: b64(VISA16) }, VISA16.slice(0, 12)],
      [{ data: b64(JSON.stringify({ note: group4(MC16, '-') })) },
        MC16.slice(0, 8)],
      // YAML block scalar: thân thẻ xuống dòng thụt lề hai khoảng trắng.
      [{ data: 'note: |\n  ' + group4(VISA16.slice(0, 8)) +
        '\n  ' + group4(VISA16.slice(8)) + '\npx: 0\n' },
        VISA16.slice(8, 12)],
      [{ data: `note=${encodeURIComponent(grouped)}&px=0` }, VISA16.slice(0, 8)],
      [{ data: `<note>${grouped}</note>` }, VISA16.slice(0, 8)],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  });

  it('sai Luhn/IIN lạ/placeholder/che một phần/metadata không chặn oan', () => {
    const flipLast = (digits: string) =>
      digits.slice(0, -1) + String((Number(digits.at(-1)) + 1) % 10);
    const keyId = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6']
      .join('-');
    const benignCases: unknown[] = [
      // Sai checksum Luhn một số cuối (liền và nhóm).
      { note: flipLast(VISA16) },
      { note: group4(flipLast(MC16)) },
      // IIN lạ dù Luhn đúng: đầu 9 (không phải 9704), đầu 1, đầu 8.
      { note: pan('9123', 16, 61) },
      { note: group4(pan('1234', 16, 67)) },
      { note: pan('86', 15, 73) },
      // Độ dài ngoài 13–19: CCCD 12 số, dãy 20 số.
      { note: '0012' + synth(8, 3) },
      { note: '4' + synth(19, 5) },
      // Placeholder thẻ test công khai: ít chữ số phân biệt.
      { note: ['41', '11'].join('') + ' ' + '1111 1111 1111' },
      { note: '4242 4242 4242 4242' },
      { note: '0'.repeat(16) },
      // Số che một phần (6 đầu/4 cuối) không còn vật liệu đầy đủ.
      { note: `${VISA16.slice(0, 4)} ${VISA16.slice(4, 6)}** **** ${VISA16.slice(12)}` },
      { note: `thẻ **** **** **** ${VISA16.slice(12)} hết hạn 12/28` },
      // Nhắc tên hãng/định dạng không kèm vật liệu.
      { note: 'thanh toán Visa/Mastercard/Napas, PAN 16 số limit=100' },
      { note: `mã máy ${keyId} đã escrow` },
      { note: 'điện thoại 0901234567, ngày 2027-01-01, giờ 08:00' },
      {
        cardEnabled: true,
        cardLength: 16,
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

    const hidden = hide({ note: group4(VISA16), px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden })))
      .not.toContain(VISA16.slice(0, 8));
    expect(hasNonNullSecretField({ meta: { note: group4(MC16) } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: group4(VISA16) },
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
          i === 99 ? { ...r, note: group4(VISA16) } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Thẻ ${group4(VISA16)}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(VISA16.slice(0, 8));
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: group4(MC16) } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
