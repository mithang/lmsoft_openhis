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
 * mrqc vòng 63 S4 — share mnemonic SLIP-0039 (Shamir) trần
 * (residual vòng 57/61/62): một share 20 từ (bí mật 128 bit)
 * hoặc 33 từ (256 bit) thuộc wordlist 1024 từ, checksum
 * RS1024 30 bit hợp lệ, nằm dưới khóa lành tính/giữa văn
 * xuôi từng lọt nguyên vẹn vì scanner mnemonic vòng 57 chỉ
 * nhận wordlist/checksum BIP39 và họ tách field vòng 61 chỉ
 * ghép được định dạng đã biết. Đủ ngưỡng share là khôi phục
 * được bí mật gốc nên từng share phải fail-closed mọi cửa
 * (guard/strip/schema, JSON trùng khóa/base64/một-nháy,
 * YAML/query/XML/văn xuôi, mảng từ, tách field word1..word20/
 * note1-note2, Map/prototype/function, Proxy giấu note) theo
 * đúng đặc tả SLIP-0039: mọi từ thuộc wordlist, metadata
 * id/ext/e/GI/Gt/g/I/t hợp lệ (Gt <= g, GI <= g), bit đệm
 * của share value bằng 0, checksum RS1024 với chuỗi tùy biến
 * "shamir"/"shamir_extendable" theo bit ext. Sai checksum,
 * 19 từ, metadata lệch ngưỡng/bit đệm khác 0 dù checksum
 * khớp, nhắc tên SLIP39/Shamir, văn xuôi Anh/Việt, metadata
 * shareCount/slip39Enabled, CCCD/GUID, GetAppToken Token JWT
 * + MustChangePassword, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên. Fixture sinh tại
 * chỗ từ pool 143 từ đầu wordlist công khai + checksum tính
 * lúc chạy, không commit share dạng thật. Residual:
 * Electrum/Monero mnemonic, share đánh số 1. word 2. word,
 * cột share trong bảng cột–hàng mỗi từ một ô, hex 64 trần
 * không ngữ cảnh.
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

// Pool 143 từ đầu wordlist SLIP-0039 (chỉ số 0..142, danh
// sách công khai) để sinh share tổng hợp tại chỗ.
const POOL = (
  'academic acid acne acquire acrobat activity actress adapt adequate ' +
  'adjust admit adorn adult advance advocate afraid again agency agree ' +
  'aide aircraft airline airport ajar alarm album alcohol alien alive ' +
  'alpha already alto aluminum always amazing ambition amount amuse ' +
  'analysis anatomy ancestor ancient angel angry animal answer antenna ' +
  'anxiety apart aquatic arcade arena argue armed artist artwork aspect ' +
  'auction august aunt average aviation avoid award away axis axle beam ' +
  'beard beaver become bedroom behavior being believe belong benefit ' +
  'best beyond bike biology birthday bishop black blanket blessing ' +
  'blimp blind blue body bolt boring born both boundary bracelet ' +
  'branch brave breathe briefing broken brother browser bucket budget ' +
  'building bulb bulge bumpy bundle burden burning busy buyer cage ' +
  'calcium camera campus canyon capacity capital capture carbon cards ' +
  'careful cargo carpet carve category cause ceiling center ceramic ' +
  'champion change charity check chemical chest chew chubby cinema civil'
).split(' ');

const RS1024_GEN = [
  0xe0e040, 0x1c1c080, 0x3838100, 0x7070200, 0xe0e0009,
  0x1c0c2412, 0x38086c24, 0x3090fc48, 0x21b1f890, 0x3f3f120,
];

function rs1024Polymod(values: readonly number[]): number {
  let chk = 1;
  for (const value of values) {
    const top = chk >> 20;
    chk = ((chk & 0xfffff) << 10) ^ value;
    for (let i = 0; i < 10; i += 1) {
      if ((top >> i) & 1) chk ^= RS1024_GEN[i];
    }
  }
  return chk;
}

function customization(indices: readonly number[]): string {
  // Bit ext là bit 4 của từ thứ hai (id 15 | ext 1 | e 4).
  return (indices[1] >> 4) & 1 ? 'shamir_extendable' : 'shamir';
}

function checksumValid(indices: readonly number[]): boolean {
  const cs = [...customization(indices)].map((ch) => ch.charCodeAt(0));
  return rs1024Polymod([...cs, ...indices]) === 1;
}

function createChecksum(data: readonly number[]): number[] {
  const cs = [...customization(data)].map((ch) => ch.charCodeAt(0));
  const polymod = rs1024Polymod([...cs, ...data, 0, 0, 0]) ^ 1;
  return [20, 10, 0].map((shift) => (polymod >> shift) & 1023);
}

/**
 * Share tổng hợp: 4 từ metadata cho trước, share value theo
 * công thức xác định trên pool, hai từ dữ liệu cuối duyệt
 * trên pool để 3 từ checksum cũng nằm trong pool.
 */
function synthShare(
  wordCount: number,
  metadata: readonly [number, number, number, number],
  seed: number,
  firstShareWord?: number,
): string[] {
  const dataLength = wordCount - 3;
  const data = Array.from({ length: dataLength }, (_, i) => {
    if (i < 4) return metadata[i];
    if (i === 4 && firstShareWord !== undefined) return firstShareWord;
    // Từ share đầu phải thỏa bit đệm 0: chỉ số nhỏ hơn 64.
    if (i === 4) return (seed * 13 + 7) % 64;
    return (i * 37 + seed * 11 + 5) % POOL.length;
  });
  for (let a = 0; a < POOL.length; a += 1) {
    for (let b = 0; b < POOL.length; b += 1) {
      data[dataLength - 2] = a;
      data[dataLength - 1] = b;
      const checksum = createChecksum(data);
      if (checksum.every((index) => index < POOL.length)) {
        return [...data, ...checksum].map((index) => POOL[index]);
      }
    }
  }
  throw new Error('không sinh được share tổng hợp');
}

// id 2979 (w0=93, id&31=3), e=1; ext=0 -> w1=97, ext=1 -> 113.
const META_BASIC: readonly [number, number, number, number] = [93, 97, 0, 1];
const META_EXTENDABLE: readonly [number, number, number, number] = [
  93, 113, 0, 1,
];
// GI=1, Gt=1, g=4, I=2, t=2 -> w2=69, w3=34.
const META_GROUP: readonly [number, number, number, number] = [93, 97, 69, 34];

const WORDS20 = synthShare(20, META_BASIC, 63);
const SHARE20 = WORDS20.join(' ');
const FRAG20 = WORDS20.slice(5, 8).join(' ');
const WORDS33 = synthShare(33, META_BASIC, 64);
const SHARE33 = WORDS33.join(' ');
const FRAG33 = WORDS33.slice(10, 13).join(' ');
const WORDS_EXT = synthShare(20, META_EXTENDABLE, 65);
const SHARE_EXT = WORDS_EXT.join(' ');
const WORDS_GROUP = synthShare(20, META_GROUP, 66);
const SHARE_GROUP = WORDS_GROUP.join(' ');

const indicesOf = (words: readonly string[]) =>
  words.map((word) => POOL.indexOf(word));

describe('mrqc r63 s4 — share mnemonic SLIP-0039 trần', () => {
  it('fixture đúng đặc tả SLIP-0039 20/33 từ checksum RS1024 hợp lệ', () => {
    expect(POOL).toHaveLength(143);
    expect(new Set(POOL).size).toBe(143);
    expect(WORDS20).toHaveLength(20);
    expect(WORDS33).toHaveLength(33);
    expect(new Set(WORDS20).size).toBeGreaterThan(8);
    expect(new Set(WORDS33).size).toBeGreaterThan(12);
    expect(checksumValid(indicesOf(WORDS20))).toBe(true);
    expect(checksumValid(indicesOf(WORDS33))).toBe(true);
    expect(checksumValid(indicesOf(WORDS_EXT))).toBe(true);
    expect(checksumValid(indicesOf(WORDS_GROUP))).toBe(true);
    // Đổi từ cuối làm sai checksum.
    const broken = indicesOf(WORDS20);
    broken[19] = (broken[19] + 1) % POOL.length;
    expect(checksumValid(broken)).toBe(false);
  }, 60_000);

  it('share 20/33 từ, ext/group, mọi ngăn cách trong văn xuôi bị chặn', () => {
    const title = WORDS20
      .map((word) => word[0].toUpperCase() + word.slice(1))
      .join(' ');
    const cases: Array<[unknown, string]> = [
      [{ note: SHARE20 }, FRAG20],
      [{ note: SHARE33 }, FRAG33],
      [{ note: SHARE_EXT }, WORDS_EXT.slice(5, 8).join(' ')],
      [{ note: SHARE_GROUP }, WORDS_GROUP.slice(5, 8).join(' ')],
      [{ note: `trước ${SHARE20} sau` }, FRAG20],
      [{ meta: { item: { value: SHARE20 } } }, FRAG20],
      [{ note: title }, title.split(' ').slice(5, 8).join(' ')],
      [{ note: SHARE20.toUpperCase() }, FRAG20.toUpperCase()],
      [{ note: WORDS20.join(', ') }, WORDS20.slice(5, 8).join(', ')],
      [{ note: WORDS20.join(',') }, WORDS20.slice(5, 8).join(',')],
      [{ note: WORDS20.join('\n') }, WORDS20.slice(5, 8).join('\n')],
      [{ note: WORDS20.join('\t') }, WORDS20.slice(5, 8).join('\t')],
      [{ note: WORDS20.join('  ') }, WORDS20.slice(5, 8).join('  ')],
      [{ note: WORDS20.join('\u00a0') }, WORDS20.slice(5, 8).join('\u00a0')],
      [{ note: `"${SHARE20}"` }, FRAG20],
      [{ note: `(${SHARE20})` }, FRAG20],
      // Hai share nối nhau / share nằm sau từ wordlist lạ.
      [{ note: `${SHARE20} ${SHARE33}` }, FRAG20],
      [{ note: `academic ${SHARE20}` }, FRAG20],
      // Mảng từ và container object/Map/prototype.
      [{ note: WORDS20 }, WORDS20[6]],
      [{ items: ['lành tính', { note: WORDS33 }] }, WORDS33[11]],
      [{ data: new Map<string, unknown>([['note', SHARE20]]) }, FRAG20],
      [Object.assign(Object.create({ note: SHARE20 }), { px: 0 }), FRAG20],
    ];
    for (const [payload, fragment] of cases) {
      expectBlocked(payload, fragment);
    }
    const fn = Object.assign(() => null, { note: SHARE20 });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(FRAG20);

    // Đảo ngược toàn share vẫn bị chặn qua cách đọc thay thế.
    const reversed = [...SHARE20].reverse().join('');
    expectBlocked({ note: reversed }, [...FRAG20].reverse().join(''));

    // Strip thay toàn share, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${SHARE20} sau limit=100`,
        empty: [],
        nothing: null,
        px: 0,
        flag: false,
      }),
    ).toEqual({
      note: 'trước null sau limit=100',
      empty: [],
      nothing: null,
      px: 0,
      flag: false,
    });
    // Mảng từ: phần tử thuộc share null hóa, field anh em giữ.
    const strippedArray = stripPayload({
      note: WORDS20,
      px: 0,
      label: 'lành tính',
    }) as { note: unknown[]; px: number; label: string };
    expect(strippedArray.note).toEqual(Array<null>(20).fill(null));
    expect(strippedArray.px).toBe(0);
    expect(strippedArray.label).toBe('lành tính');
    expect(
      QcItemSchema.safeParse({
        Id: 1,
        Name: 'A',
        data: { note: SHARE20 },
      }).success,
    ).toBe(false);
  }, 60_000);

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML/tách field bị chặn', () => {
    const wordFields = Object.fromEntries(
      WORDS20.map((word, i) => [`word${i + 1}`, word]),
    );
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: SHARE20 }) }, FRAG20],
      // Khóa trùng: share trước, lành tính sau che bản parse.
      [
        { data: `{"note":${JSON.stringify(SHARE20)},"note":"lành tính"}` },
        FRAG20,
      ],
      [{ data: `{'note':'${SHARE20}','note':'lành tính'}` }, FRAG20],
      [{ data: b64(SHARE20) }, FRAG20],
      [{ data: b64(JSON.stringify({ note: SHARE20 })) }, FRAG20],
      [{ data: `note: |\n  ${WORDS20.join('\n  ')}\npx: 0\n` },
        WORDS20.slice(5, 8).join('\n  ')],
      [{ data: `note=${encodeURIComponent(SHARE20)}&px=0` }, FRAG20],
      [{ data: `<note>${SHARE20}</note>` }, FRAG20],
      [
        { data: `<a href="?v=${encodeURIComponent(SHARE20)}">xem</a>` },
        FRAG20,
      ],
      [{ data: `dán nhầm share: ${SHARE33} vào nhật ký` }, FRAG33],
      // Tách field: từng từ một field, hoặc hai nửa note1/note2.
      [{ meta: wordFields }, WORDS20[6]],
      [
        {
          note1: WORDS20.slice(0, 10).join(' '),
          note2: WORDS20.slice(10).join(' '),
        },
        WORDS20[6],
      ],
      [
        {
          share1: WORDS33.slice(0, 17).join(' '),
          share2: WORDS33.slice(17).join(' '),
        },
        WORDS33[11],
      ],
    ];
    for (const [payload, fragment] of cases) {
      expectBlocked(payload, fragment);
    }
  }, 60_000);

  it('sai checksum/metadata lệch/văn xuôi/nhắc định dạng không chặn oan', () => {
    const guid = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6'].join(
      '-',
    );
    const brokenWords = [...WORDS20];
    brokenWords[19] = POOL[(indicesOf(WORDS20)[19] + 1) % POOL.length];
    // Checksum khớp nhưng metadata lệch: Gt=2 > g=0.
    const badGroupThreshold = synthShare(20, [93, 97, 8, 1], 67);
    // Checksum khớp nhưng GI=2 > g=0.
    const badGroupIndex = synthShare(20, [93, 97, 128, 1], 68);
    // Checksum khớp nhưng bit đệm share 33 từ khác 0 (từ đầu >= 64).
    const badPadding = synthShare(33, META_BASIC, 69, 100);
    expect(checksumValid(indicesOf(badGroupThreshold))).toBe(true);
    expect(checksumValid(indicesOf(badGroupIndex))).toBe(true);
    expect(checksumValid(indicesOf(badPadding))).toBe(true);

    const benignCases: unknown[] = [
      // Nhắc tên định dạng không kèm share.
      { note: 'SLIP-0039 Shamir share gồm 20 hoặc 33 từ, checksum RS1024' },
      { note: 'hướng dẫn sao lưu ví bằng cụm từ khôi phục an toàn' },
      // Sai checksum / thiếu từ / lặp một từ / dãy đầu wordlist.
      { note: brokenWords.join(' ') },
      { note: WORDS20.slice(0, 19).join(' ') },
      { note: Array<string>(20).fill('academic').join(' ') },
      { note: POOL.slice(0, 20).join(' ') },
      { note: brokenWords },
      { note: WORDS20.slice(0, 19) },
      // Metadata lệch ngưỡng/bit đệm dù checksum khớp.
      { note: badGroupThreshold.join(' ') },
      { note: badGroupIndex.join(' ') },
      { note: badPadding.join(' ') },
      // Văn xuôi tiếng Anh/tiếng Việt, nhãn nghiệp vụ.
      {
        note:
          'the patient was admitted to the hospital with severe chest ' +
          'pain and high fever during the night shift for observation',
      },
      {
        note:
          'Bệnh nhân nhập viện vì đau ngực, bác sĩ chỉ định xét nghiệm ' +
          'máu và chụp X-quang phổi thẳng vào sáng hôm sau',
      },
      // Metadata share và khóa nghiệp vụ gần tên.
      {
        shareCount: 3,
        shareThreshold: 2,
        slip39Enabled: true,
        shamirScheme: 'SLIP-0039',
        px: 0,
        flag: false,
        empty: [],
        nothing: null,
      },
      // CCCD/GUID/limit và nhật ký lành tính.
      { cccd: '079201001234', id: guid, note: 'limit=100' },
      { data: '2027-01-01T08:00:00 INFO GetAppToken thành công px=0' },
      { name: 'Hồ sơ A', empty: [], nothing: null, px: 0, flag: false },
    ];
    for (const payload of benignCases) expectBenign(payload);
  }, 60_000);

  it('Proxy giấu note fail-closed; GetAppToken + limit=100 giữ nguyên', () => {
    const hide = (target: Record<string, unknown>, visible: string[]) =>
      new Proxy(target, {
        ownKeys: () => visible,
        getOwnPropertyDescriptor: (t, prop) =>
          typeof prop === 'string' && visible.includes(prop)
            ? { enumerable: true, configurable: true, value: t[prop] }
            : undefined,
      });
    const hidden = hide({ note: SHARE20, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(
      FRAG20,
    );
    expect(hasNonNullSecretField({ meta: { note: SHARE20 } })).toBe(true);
    // ownKeys giấu từ cuối khi word1..word19 hiện: probe trực
    // tiếp tên mảnh còn thiếu bắt share tách field.
    const wordFields = Object.fromEntries(
      WORDS20.map((word, i) => [`word${i + 1}`, word]),
    );
    const hiddenLastWord = hide(
      wordFields,
      WORDS20.slice(0, 19).map((_, i) => `word${i + 1}`),
    );
    expect(hasNonNullSecretField({ meta: hiddenLastWord })).toBe(true);
    expect(
      JSON.stringify(stripPayload({ meta: hiddenLastWord })),
    ).not.toContain(WORDS20[6]);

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
        meta: { note: SHARE20 },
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
        rows: rows.map((r, i) => (i === 99 ? { ...r, note: SHARE20 } : r)),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [
          {
            Id: 'l1',
            Description: `share: ${SHARE20} dán nhầm vào nhật ký`,
          },
        ],
        total: 1,
        page: 1,
        records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(FRAG20);
    expect(grid.rows[0]?.description).toContain('vào nhật ký');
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
          rows: [
            {
              Id: 'r1',
              Name: 'Vai trò',
              meta: { note: SHARE20 },
            },
          ],
          total: 1,
          page: 1,
          records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 60_000);
});
