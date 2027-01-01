import { createHash } from 'node:crypto';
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
 * mrqc vòng 57 S4 — mnemonic BIP39 trần (12/15/18/21/24 từ
 * tiếng Anh, checksum hợp lệ) nằm dưới khóa lành tính/giữa
 * văn xuôi từng lọt nguyên vẹn vì tên khóa mnemonic/
 * seedPhrase đã đóng vòng 38 nhưng chính cụm từ khôi phục
 * không kèm tên credential thì không scanner nào nhận diện
 * (residual ghi từ vòng 42). Dán cụm khôi phục ví vào ghi
 * chú/nhật ký là lộ toàn bộ khóa dẫn xuất. Nay fail-closed
 * mọi cửa (guard/strip/schema, JSON trùng khóa/base64/
 * một-nháy, YAML block/query/XML, mảng từ, Map/prototype/
 * function, Proxy giấu note) theo đúng đặc tả BIP39: mọi từ
 * thuộc wordlist tiếng Anh 2048 từ + checksum SHA-256 của
 * entropy khớp, ngăn cách khoảng trắng/tab/xuống dòng/dấu
 * phẩy, không phân biệt hoa thường; strip thay toàn cụm,
 * giữ văn còn lại. Nhắc tên BIP39/mnemonic, cụm sai checksum
 * (abandon ×12, zoo ×12), 11 từ, văn xuôi tiếng Anh/tiếng
 * Việt, GUID/CCCD/mã bệnh nhân, GetAppToken Token JWT, lưới
 * người dùng limit=100, nhật ký lành tính và []/0/null/
 * false giữ nguyên. Fixture sinh tại chỗ từ pool từ công
 * khai đầu wordlist + checksum tính lúc chạy, không commit
 * cụm khôi phục dạng thật. Residual: mnemonic sai checksum/
 * thiếu từ, wordlist phi-Anh (Nhật/Trung/Hàn...), Electrum/
 * SLIP39, dạng đánh số 1. word 2. word, tách field
 * word1..word12 là họ khác, chưa đóng.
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

// Pool 136 từ đầu wordlist BIP39 tiếng Anh (chỉ số 0..135,
// danh sách công khai) để sinh cụm tổng hợp tại chỗ.
const POOL =
  'abandon ability able about above absent absorb abstract absurd abuse access accident account accuse achieve acid acoustic acquire across act action actor actress actual adapt add addict address adjust admit adult advance advice aerobic affair afford afraid again age agent agree ahead aim air airport aisle alarm album alcohol alert alien all alley allow almost alone alpha already also alter always amateur amazing among amount amused analyst anchor ancient anger angle angry animal ankle announce annual another answer antenna antique anxiety any apart apology appear apple approve april arch arctic area arena argue arm armed armor army around arrange arrest arrive arrow art artefact artist artwork ask aspect assault asset assist assume asthma athlete atom attack attend attitude attract auction audit august aunt author auto autumn average avocado avoid awake aware away awesome awful awkward axis'.split(
    ' ',
  );

function checksumValid(indices: number[]): boolean {
  const bits = indices
    .map((index) => index.toString(2).padStart(11, '0'))
    .join('');
  const entropyBits = (bits.length * 32) / 33;
  const entropy = Buffer.from(
    bits
      .slice(0, entropyBits)
      .match(/.{8}/g)!
      .map((byte) => parseInt(byte, 2)),
  );
  const checksum =
    createHash('sha256').update(entropy).digest()[0] >>
    (8 - (bits.length - entropyBits));
  return parseInt(bits.slice(entropyBits), 2) === checksum;
}

// Cụm tổng hợp: n-1 từ đầu theo công thức xác định trên pool,
// từ cuối tìm trong pool sao cho checksum BIP39 khớp.
function synthPhrase(wordCount: number): string[] {
  const first = Array.from(
    { length: wordCount - 1 },
    (_, i) => (i * 37 + 7) % POOL.length,
  );
  for (let last = 0; last < POOL.length; last += 1) {
    if (checksumValid([...first, last])) {
      return [...first.map((index) => POOL[index]), POOL[last]];
    }
  }
  throw new Error('không sinh được cụm tổng hợp');
}

const WORDS12 = synthPhrase(12);
const PHRASE12 = WORDS12.join(' ');
const FRAGMENT12 = WORDS12.slice(3, 6).join(' ');
const WORDS24 = synthPhrase(24);
const PHRASE24 = WORDS24.join(' ');
const FRAGMENT24 = WORDS24.slice(10, 13).join(' ');

// Cụm entropy 0 / 0xff kinh điển, ghép mảnh lúc chạy.
const zeroPhrase = (wordCount: number, last: string) =>
  [...Array<string>(wordCount - 1).fill('abandon'), last].join(' ');
const ffPhrase = (wordCount: number, last: string) =>
  [...Array<string>(wordCount - 1).fill('zoo'), last].join(' ');

describe('mrqc r57 s4 — mnemonic BIP39 trần', () => {
  it('fixture đúng đặc tả BIP39 12/24 từ checksum hợp lệ', () => {
    expect(POOL).toHaveLength(136);
    expect(WORDS12).toHaveLength(12);
    expect(WORDS24).toHaveLength(24);
    expect(new Set(WORDS12).size).toBeGreaterThan(8);
    expect(new Set(WORDS24).size).toBeGreaterThan(16);
    // Sai checksum thì không phải mnemonic hợp lệ.
    expect(checksumValid(Array<number>(12).fill(0))).toBe(false);
  }, 60_000);

  it('mọi dạng mnemonic trong văn xuôi/khóa lành tính bị chặn', () => {
    const title = WORDS12
      .map((word) => word[0].toUpperCase() + word.slice(1))
      .join(' ');
    const cases: Array<[unknown, string]> = [
      [{ note: `trước ${PHRASE12} sau` }, FRAGMENT12],
      [{ note: PHRASE24 }, FRAGMENT24],
      [{ meta: { item: { value: PHRASE12 } } }, FRAGMENT12],
      [{ note: title }, title.split(' ').slice(3, 6).join(' ')],
      [{ note: PHRASE12.toUpperCase() }, FRAGMENT12.toUpperCase()],
      [{ note: WORDS12.join(', ') }, WORDS12.slice(3, 6).join(', ')],
      [{ note: WORDS12.join(',') }, WORDS12.slice(3, 6).join(',')],
      [{ note: WORDS12.join('\n') }, WORDS12.slice(3, 6).join('\n')],
      [{ note: WORDS12.join('\t') }, WORDS12.slice(3, 6).join('\t')],
      [{ note: WORDS12.join('  ') }, WORDS12.slice(3, 6).join('  ')],
      [{ note: WORDS12.join('\u00a0') }, WORDS12.slice(3, 6).join('\u00a0')],
      [{ note: `"${PHRASE12}"` }, FRAGMENT12],
      [{ note: `\`${PHRASE12}\`` }, FRAGMENT12],
      [{ note: `(${PHRASE12})` }, FRAGMENT12],
      // 15/18/21/24 từ entropy 0 và 12/24 từ entropy 0xff.
      [{ note: zeroPhrase(15, 'address') }, 'abandon abandon'],
      [{ note: zeroPhrase(18, 'agent') }, 'abandon abandon'],
      [{ note: zeroPhrase(21, 'admit') }, 'abandon abandon'],
      [{ note: zeroPhrase(24, 'art') }, 'abandon abandon'],
      [{ note: ffPhrase(12, 'wrong') }, 'zoo zoo'],
      [{ note: ffPhrase(24, 'vote') }, 'zoo zoo'],
      // Cụm nằm trong dãy từ BIP39 dài hơn / hai cụm nối nhau.
      [{ note: `zoo ${PHRASE12}` }, FRAGMENT12],
      [{ note: `${PHRASE12} ${PHRASE12}` }, FRAGMENT12],
      // Mảng từ và container object.
      [{ note: WORDS12 }, WORDS12[4]],
      [{ items: ['lành tính', { note: WORDS24 }] }, WORDS24[11]],
      [{ data: new Map<string, unknown>([['note', PHRASE12]]) },
        FRAGMENT12],
      [Object.assign(Object.create({ note: PHRASE12 }), { px: 0 }),
        FRAGMENT12],
    ];
    for (const [payload, fragment] of cases) {
      expectBlocked(payload, fragment);
    }
    const fn = Object.assign(() => null, { note: PHRASE12 });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn })))
      .not.toContain(FRAGMENT12);

    // Đảo ngược/rot13 toàn cụm vẫn bị chặn qua cách đọc thay thế.
    const reversed = [...PHRASE12].reverse().join('');
    expectBlocked(
      { note: reversed },
      [...FRAGMENT12].reverse().join(''),
    );
    const rot13 = PHRASE12.replace(/[a-z]/g, (ch) =>
      String.fromCharCode(((ch.charCodeAt(0) - 97 + 13) % 26) + 97),
    );
    expectBlocked({ note: rot13 }, rot13.split(' ').slice(3, 6).join(' '));

    // Strip thay toàn cụm, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${PHRASE12} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước null sau limit=100',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: PHRASE12 },
      }).success,
    ).toBe(false);
  }, 60_000);

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: PHRASE12 }) }, FRAGMENT12],
      // Khóa trùng: mnemonic trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(PHRASE12)},"note":"lành tính"}` },
        FRAGMENT12],
      [{ data: `{'note':'${PHRASE12}','note':'lành tính'}` },
        FRAGMENT12],
      [{ data: b64(PHRASE12) }, FRAGMENT12],
      [{ data: b64(JSON.stringify({ note: PHRASE12 })) }, FRAGMENT12],
      // YAML block scalar: mỗi từ một dòng thụt lề.
      [{ data: `note: |\n  ${WORDS12.join('\n  ')}\npx: 0\n` },
        WORDS12.slice(3, 6).join('\n  ')],
      [{ data: `note=${encodeURIComponent(PHRASE12)}&px=0` },
        FRAGMENT12],
      [{ data: `<note>${PHRASE12}</note>` }, FRAGMENT12],
      [{ data: `<a href="?v=${encodeURIComponent(PHRASE12)}">xem</a>` },
        FRAGMENT12],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  }, 60_000);

  it('nhắc định dạng/sai checksum/văn xuôi không chặn oan', () => {
    const guid = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6']
      .join('-');
    // Thay từ cuối bằng từ pool khác làm sai checksum.
    const brokenLast = POOL.find(
      (word, index) =>
        word !== WORDS12[11] &&
        !checksumValid([
          ...WORDS12.slice(0, 11).map((w) => POOL.indexOf(w)),
          index,
        ]),
    )!;
    const benignCases: unknown[] = [
      // Nhắc tên định dạng không kèm cụm từ.
      { note: 'BIP39 mnemonic gồm 12 hoặc 24 từ, có checksum SHA-256' },
      { note: 'seed phrase recovery wallet backup hướng dẫn sử dụng' },
      // Sai checksum / thiếu từ / dãy từ đầu wordlist.
      { note: Array<string>(12).fill('abandon').join(' ') },
      { note: Array<string>(12).fill('zoo').join(' ') },
      { note: [...WORDS12.slice(0, 11), brokenLast].join(' ') },
      { note: WORDS12.slice(0, 11).join(' ') },
      { note: POOL.slice(0, 12).join(' ') },
      { note: [...WORDS12.slice(0, 11), brokenLast] },
      { note: WORDS12.slice(0, 11) },
      // Văn xuôi tiếng Anh/tiếng Việt, nhãn nghiệp vụ.
      {
        note:
          'the patient was admitted to the hospital with severe ' +
          'chest pain and high fever during the night shift',
      },
      {
        note:
          'Bệnh nhân nhập viện vì đau ngực, bác sĩ chỉ định xét ' +
          'nghiệm máu và chụp X-quang phổi thẳng',
      },
      { note: 'patient doctor nurse hospital health heart blood' },
      // GUID/CCCD/mã bệnh nhân, metadata, nhật ký lành tính.
      { note: `mã máy ${guid} đã escrow, ngày 2027-01-01 giờ 08:00` },
      { note: 'CCCD 079201001234, mã bệnh nhân BN-2026-00123, limit=100' },
      {
        mnemonicEnabled: true,
        mnemonicLength: 12,
        seedPhraseLength: 24,
        px: 0, flag: false, empty: [], nothing: null,
      },
      { data: '2027-01-01T08:00:00 INFO GetAppToken thành công px=0 limit=100' },
      { id: guid, empty: [], nothing: null, px: 0, flag: false },
    ];
    for (const payload of benignCases) expectBenign(payload);
  }, 60_000);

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

    const hidden = hide({ note: PHRASE12, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden })))
      .not.toContain(FRAGMENT12);
    expect(hasNonNullSecretField({ meta: { note: PHRASE12 } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: PHRASE12 },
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
          i === 99 ? { ...r, note: PHRASE12 } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Cụm dán nhầm ${PHRASE12}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(FRAGMENT12);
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: PHRASE12 } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 60_000);
});
