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
 * mrqc vòng 49 S4 — họ IBAN trần (ISO 13616) nằm dưới khóa
 * lành tính/giữa văn xuôi từng lọt nguyên vẹn vì không kèm tên
 * credential và không phải dãy số thuần như PAN vòng 48: mã
 * quốc gia trong sổ đăng ký IBAN + đúng độ dài tổng theo quốc
 * gia + số kiểm 02–98 + checksum mod-97 = 1, dạng điện tử
 * liền (hoa/thường) và dạng in nhóm 4 ngăn khoảng trắng (kể cả
 * NBSP)/tab/gạch ngang/en-dash/xuống dòng thụt lề, nhóm thừa
 * đứng sau. Nay fail-closed mọi cửa (guard/strip/schema, JSON
 * trùng khóa/base64/một-nháy, YAML block/query/XML,
 * Map/prototype/function, Proxy giấu note). Sai mod-97, quốc
 * gia ngoài sổ đăng ký (VN không dùng IBAN), sai độ dài theo
 * quốc gia, placeholder ít ký tự phân biệt/XXXX, IBAN che một
 * phần, BIC/SWIFT trần (mã định danh ngân hàng công khai,
 * không phải bí mật), GUID/CCCD/điện thoại, metadata,
 * GetAppToken Token JWT, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên. Đã kiểm tra trước:
 * otpauth://totp|hotp (secret=), Azure SAS (sig=), presigned
 * SigV4 (X-Amz-Signature=) và connection string ADO.NET
 * (Password=/Pwd=) đã bị chặn từ các vòng trước nên không
 * chọn lại. Fixture ghép mảnh mã quốc gia + BBAN tổng hợp +
 * số kiểm mod-97 tính tại chỗ, không dùng IBAN dạng thật/ví dụ
 * kinh điển. Residual: IBAN nhóm không đều (không phải nhóm 4
 * dạng in), IBAN dính liền ký tự chữ-số thừa thành token dài
 * hơn, cấu trúc BBAN chi tiết từng quốc gia, otpauth-migration
 * data=, mnemonic BIP39, WireGuard trần là họ khác, chưa đóng.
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

// BBAN tổng hợp xác định (LCG), không phải vật liệu tài khoản thật.
const synth = (length: number, seed: number) => {
  let state = (seed * 2654435761) % 2147483648;
  return Array.from({ length }, () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return Math.floor(state / 65536) % 10;
  }).join('');
};

const mod97 = (value: string) => {
  let rem = 0;
  for (const ch of value) {
    const digits =
      ch >= '0' && ch <= '9' ? ch : String(ch.charCodeAt(0) - 55);
    for (const digit of digits) rem = (rem * 10 + Number(digit)) % 97;
  }
  return rem;
};

// Ghép mảnh mã quốc gia + số kiểm tính tại chỗ + BBAN tổng hợp.
function iban(country: string, bban: string): string {
  const check = String(98 - mod97(bban + country + '00')).padStart(2, '0');
  return country + check + bban;
}

const group4 = (value: string, separator = ' ') =>
  value.match(/.{1,4}/g)?.join(separator) ?? value;

// [tên, giá trị, mảnh đặc trưng để kiểm strip]
const DE = iban(['D', 'E'].join(''), synth(18, 7));
const GB = iban(
  ['G', 'B'].join(''),
  ['QW', 'ER'].join('') + synth(14, 11),
);
const FR = iban(['F', 'R'].join(''), synth(23, 13));
const NO = iban(['N', 'O'].join(''), synth(11, 17));
const MT = iban(['M', 'T'].join(''), synth(27, 19));
const IBANS: Array<[string, string, string]> = [
  ['de22-contiguous', DE, DE.slice(4, 16)],
  ['de22-grouped', group4(DE), DE.slice(4, 12)],
  ['de22-hyphen', group4(DE, '-'), DE.slice(4, 8) + '-' + DE.slice(8, 12)],
  ['de22-nbsp', group4(DE, '\u00A0'), DE.slice(4, 12)],
  ['de22-endash', group4(DE, '–'), DE.slice(4, 12)],
  ['de22-lower', DE.toLowerCase(), DE.slice(4, 16)],
  ['de22-mixed-grouped', group4(DE.toLowerCase()), DE.slice(4, 12)],
  [
    'de22-wrapped',
    group4(DE.slice(0, 12)) + '\n  ' + group4(DE.slice(12)),
    DE.slice(12, 20),
  ],
  // Nhóm thừa kiểu mã tham chiếu đứng sau vẫn là IBAN ở trước.
  ['de22-extra-group', group4(DE) + ' 1228', DE.slice(4, 12)],
  ['gb22-alpha-bban', GB, GB.slice(4, 14)],
  ['gb22-grouped', group4(GB), GB.slice(4, 12)],
  ['fr27-grouped', group4(FR), FR.slice(4, 12)],
  ['no15-shortest', NO, NO.slice(4, 15)],
  ['mt31-long', group4(MT), MT.slice(4, 12)],
];

describe('mrqc r49 s4 — IBAN trần', () => {
  it('fixture đúng hình dạng từng họ', () => {
    for (const [name, value] of IBANS) {
      const compact = value.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      const core =
        name === 'de22-extra-group' ? compact.slice(0, 22) : compact;
      expect(mod97(core.slice(4) + core.slice(0, 4)), name).toBe(1);
      expect(new Set(compact).size, name).toBeGreaterThanOrEqual(4);
    }
    expect(DE).toHaveLength(22);
    expect(NO).toHaveLength(15);
    expect(MT).toHaveLength(31);
  });

  it('mọi dạng IBAN trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, value, fragment] of IBANS) {
      expectBlocked({ note: `trước ${value} sau` }, fragment);
      expectBlocked({ meta: { item: { value } } }, fragment);
      void name;
    }
    expectBlocked(
      { items: ['lành tính', { note: group4(DE) }] },
      DE.slice(4, 12),
    );
    expectBlocked(
      { data: new Map<string, unknown>([['note', group4(GB)]]) },
      GB.slice(4, 12),
    );
    expectBlocked(
      Object.assign(Object.create({ note: DE }), { px: 0 }),
      DE.slice(4, 16),
    );
    const fn = Object.assign(() => null, { note: group4(DE, '-') });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn })))
      .not.toContain(DE.slice(4, 12));

    // Strip chỉ thay đoạn IBAN, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${group4(DE)} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước null sau limit=100',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: group4(GB) },
      }).success,
    ).toBe(false);
  });

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const grouped = group4(DE);
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: grouped }) }, DE.slice(4, 12)],
      // Khóa trùng: IBAN trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(grouped)},"note":"lành tính"}` },
        DE.slice(4, 12)],
      [{ data: `{"note":"${GB}","note":"lành tính"}` }, GB.slice(4, 14)],
      [{ data: `{'note':'${grouped}','note':'lành tính'}` }, DE.slice(4, 12)],
      [{ data: b64(DE) }, DE.slice(4, 16)],
      [{ data: b64(JSON.stringify({ note: group4(GB, '-') })) },
        GB.slice(4, 12)],
      // YAML block scalar: thân IBAN xuống dòng thụt lề hai khoảng trắng.
      [{ data: 'note: |\n  ' + group4(DE.slice(0, 12)) +
        '\n  ' + group4(DE.slice(12)) + '\npx: 0\n' },
        DE.slice(12, 20)],
      [{ data: `note=${encodeURIComponent(grouped)}&px=0` }, DE.slice(4, 12)],
      [{ data: `<note>${grouped}</note>` }, DE.slice(4, 12)],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  });

  it('sai mod-97/quốc gia lạ/sai độ dài/placeholder/BIC/metadata không chặn oan', () => {
    const flipLast = (value: string) =>
      value.slice(0, -1) + String((Number(value.at(-1)) + 1) % 10);
    const keyId = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6']
      .join('-');
    const benignCases: unknown[] = [
      // Sai checksum mod-97 một số cuối (liền và nhóm).
      { note: flipLast(DE) },
      { note: group4(flipLast(GB)) },
      // Quốc gia ngoài sổ đăng ký IBAN dù mod-97 đúng (VN).
      { note: iban(['V', 'N'].join(''), synth(18, 23)) },
      { note: group4(iban(['V', 'N'].join(''), synth(18, 29))) },
      // Sai độ dài theo quốc gia dù mod-97 đúng cho độ dài đó.
      { note: iban(['D', 'E'].join(''), synth(17, 31)) },
      { note: iban(['D', 'E'].join(''), synth(19, 37)) },
      { note: group4(iban(['N', 'O'].join(''), synth(12, 41))) },
      // Placeholder: BBAN một ký tự lặp / XXXX dù số kiểm đúng.
      { note: iban(['D', 'E'].join(''), '1'.repeat(18)) },
      { note: group4(iban(['G', 'B'].join(''), 'X'.repeat(18))) },
      { note: 'DE00 0000 0000 0000 0000 00' },
      // IBAN che một phần không còn vật liệu đầy đủ.
      { note: `${DE.slice(0, 4)} **** **** **** ${DE.slice(18)}` },
      // BIC/SWIFT trần là mã định danh ngân hàng công khai.
      { note: 'BIC ' + ['DEUT', 'DEFF'].join('') + ' chi nhánh chính' },
      { note: 'SWIFT ' + ['BFTV', 'VNVX'].join('') },
      // Nhắc tên định dạng không kèm vật liệu.
      { note: 'chuyển khoản IBAN/SWIFT, IBAN Đức 22 ký tự limit=100' },
      { note: `mã máy ${keyId} đã escrow` },
      { note: 'điện thoại 0901234567, ngày 2027-01-01, giờ 08:00' },
      {
        ibanEnabled: true,
        ibanLength: 22,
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

    const hidden = hide({ note: group4(DE), px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden })))
      .not.toContain(DE.slice(4, 12));
    expect(hasNonNullSecretField({ meta: { note: group4(GB) } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: group4(DE) },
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
          i === 99 ? { ...r, note: group4(DE) } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `IBAN ${group4(DE)}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(DE.slice(4, 12));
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: group4(GB) } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
