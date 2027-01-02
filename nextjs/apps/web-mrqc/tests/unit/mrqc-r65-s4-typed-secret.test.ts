import { createHash, createHmac } from 'node:crypto';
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
 * mrqc vòng 65 S4 — mnemonic Polyseed trần (residual vòng
 * 57/63/64): cụm 16 từ thuộc wordlist tiếng Anh 2048 từ
 * dùng chung BIP39, từ đầu là checksum đa thức trên
 * GF(2048) (đa thức nguyên thủy x^11+x^2+1, syndrome
 * sum coeff[i]*2^i bằng 0 sau khi XOR coin flag 0..3 —
 * Monero/Aeon/Wownero/Beldex — vào từ thứ hai), 15 từ còn
 * lại mang 150 bit bí mật + 5 bit feature + 10 bit ngày
 * sinh ví. 16 không phải độ dài BIP39/Electrum/SLIP-0039
 * nên scanner vòng 57/63/64 đều bỏ qua, nằm dưới khóa lành
 * tính/giữa văn xuôi từng lọt nguyên vẹn; lộ cụm là dẫn
 * xuất được khóa chi tiêu Monero. Nay fail-closed mọi cửa
 * (guard/strip/schema, JSON trùng khóa/base64/một-nháy,
 * YAML/query/XML/văn xuôi, mảng từ, tách field
 * word1..word16/note1-note2, Map/prototype/function, Proxy
 * giấu note, dạng viết tắt 4 ký tự đầu mỗi từ mà ví chấp
 * nhận khi khôi phục) theo đúng đặc tả Polyseed. Sai
 * checksum, 15 từ, abandon lặp 16 (bí mật 0 placeholder),
 * dãy đầu wordlist, nhắc tên Polyseed/Monero, văn xuôi
 * Anh/Việt, metadata polyseedEnabled, CCCD/GUID,
 * GetAppToken Token JWT + MustChangePassword, lưới người
 * dùng limit=100, nhật ký lành tính và []/0/null/false giữ
 * nguyên. Fixture sinh tại chỗ từ pool 136 từ đầu wordlist
 * công khai + checksum GF tính lúc chạy, đồng thời ép mọi
 * cửa sổ con 12/15 từ sai checksum BIP39 và sai tiền tố
 * Electrum để chứng minh không phải scanner vòng 57/64 bắt
 * hộ, không commit cụm dạng thật. Residual: mnemonic
 * Monero legacy 25/13 từ (wordlist 1626 từ riêng, checksum
 * CRC32), Electrum cũ pre-2.0 cùng wordlist 1626 không
 * checksum, Polyseed coin flag >3 (coin mới đăng ký sau),
 * wordlist phi-Anh, dạng đánh số 1. word 2. word, cột
 * mnemonic trong bảng cột–hàng mỗi từ một ô.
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

// Pool 136 từ đầu wordlist BIP39/Polyseed tiếng Anh (chỉ số
// 0..135, danh sách công khai) để sinh cụm tổng hợp tại chỗ.
const POOL =
  'abandon ability able about above absent absorb abstract absurd abuse access accident account accuse achieve acid acoustic acquire across act action actor actress actual adapt add addict address adjust admit adult advance advice aerobic affair afford afraid again age agent agree ahead aim air airport aisle alarm album alcohol alert alien all alley allow almost alone alpha already also alter always amateur amazing among amount amused analyst anchor ancient anger angle angry animal ankle announce annual another answer antenna antique anxiety any apart apology appear apple approve april arch arctic area arena argue arm armed armor army around arrange arrest arrive arrow art artefact artist artwork ask aspect assault asset assist assume asthma athlete atom attack attend attitude attract auction audit august aunt author auto autumn average avocado avoid awake aware away awesome awful awkward axis'.split(
    ' ',
  );

/** Nhân GF(2048) với đa thức nguyên thủy x^11+x^2+1 (0x805). */
function gfMul(a: number, b: number): number {
  let result = 0;
  let x = a;
  let y = b;
  while (y !== 0) {
    if ((y & 1) === 1) result ^= x;
    y >>= 1;
    x <<= 1;
    if ((x & 0x800) !== 0) x ^= 0x805;
  }
  return result;
}

/** Syndrome Polyseed: sum coeff[i]*2^i trên GF(2048). */
function polyseedSyndrome(indices: readonly number[]): number {
  let acc = 0;
  for (let i = indices.length - 1; i >= 0; i -= 1) {
    acc = gfMul(acc, 2) ^ indices[i];
  }
  return acc;
}

function bip39ChecksumValid(indices: readonly number[]): boolean {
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

function electrumValid(words: readonly string[]): boolean {
  const prefix = createHmac('sha512', 'Seed version')
    .update(words.join(' '))
    .digest('hex')
    .slice(0, 3);
  return (
    prefix.startsWith('01') ||
    prefix === '100' ||
    prefix === '101' ||
    prefix === '102'
  );
}

/** Mọi cửa sổ con bị scanner vòng 57/64 bắt hộ đều phải sai. */
function noPriorScannerWindow(indices: readonly number[]): boolean {
  const words = indices.map((index) => POOL[index]);
  for (let start = 0; start + 12 <= 16; start += 1) {
    if (bip39ChecksumValid(indices.slice(start, start + 12))) return false;
    if (electrumValid(words.slice(start, start + 12))) return false;
  }
  for (let start = 0; start + 15 <= 16; start += 1) {
    if (bip39ChecksumValid(indices.slice(start, start + 15))) return false;
  }
  return true;
}

/**
 * Cụm tổng hợp: 15 từ dữ liệu theo công thức xác định trên
 * pool, hai từ cuối duyệt trên pool để từ checksum suy ra
 * (syndrome của 15 từ dữ liệu) cũng nằm trong pool, cụm
 * không bị scanner vòng 57/64 bắt hộ và từ thứ hai XOR coin
 * flag 3 vẫn nằm trong pool.
 */
function synthPhrase(seed: number): number[] {
  const data = Array.from(
    { length: 15 },
    (_, i) => ((i + 1) * 37 + seed) % POOL.length,
  );
  if ((data[0] ^ 3) >= POOL.length) throw new Error('seed xấu');
  for (let a = 0; a < POOL.length; a += 1) {
    for (let b = 0; b < POOL.length; b += 1) {
      const candidate = [...data];
      candidate[13] = a;
      candidate[14] = b;
      const checksum = polyseedSyndrome([0, ...candidate]);
      if (checksum >= POOL.length) continue;
      const indices = [checksum, ...candidate];
      if (new Set(indices).size <= 10) continue;
      if (!noPriorScannerWindow(indices)) continue;
      return indices;
    }
  }
  throw new Error('không sinh được cụm tổng hợp');
}

const INDICES = synthPhrase(65);
const WORDS = INDICES.map((index) => POOL[index]);
const PHRASE = WORDS.join(' ');
const FRAG = WORDS.slice(3, 6).join(' ');
// Coin flag 3 (Beldex) XOR vào từ thứ hai sau checksum.
const COIN_INDICES = [...INDICES];
COIN_INDICES[1] ^= 3;
const COIN_WORDS = COIN_INDICES.map((index) => POOL[index]);
const COIN_PHRASE = COIN_WORDS.join(' ');
// Dạng viết tắt 4 ký tự đầu mỗi từ (ví chấp nhận khi khôi phục).
const ABBREV_WORDS = WORDS.map((word) => word.slice(0, 4));
const ABBREV_PHRASE = ABBREV_WORDS.join(' ');

describe('mrqc r65 s4 — mnemonic Polyseed trần', () => {
  it('fixture đúng đặc tả Polyseed, không bị scanner cũ bắt hộ', () => {
    expect(POOL).toHaveLength(136);
    expect(new Set(POOL).size).toBe(136);
    expect(WORDS).toHaveLength(16);
    // Coin Monero (0): syndrome bằng 0; coin 3: syndrome 3*2.
    expect(polyseedSyndrome(INDICES)).toBe(0);
    expect(polyseedSyndrome(COIN_INDICES)).toBe(gfMul(3, 2));
    expect(new Set(WORDS).size).toBeGreaterThan(10);
    expect(noPriorScannerWindow(INDICES)).toBe(true);
    // Viết tắt thật sự rút ngắn ít nhất vài từ dài hơn 4 ký tự.
    expect(
      WORDS.filter((word, i) => ABBREV_WORDS[i].length < word.length).length,
    ).toBeGreaterThan(2);
  }, 60_000);

  it('cụm 16 từ coin 0/3, viết tắt, mọi ngăn cách bị chặn', () => {
    const title = WORDS
      .map((word) => word[0].toUpperCase() + word.slice(1))
      .join(' ');
    const cases: Array<[unknown, string]> = [
      [{ note: PHRASE }, FRAG],
      [{ note: COIN_PHRASE }, COIN_WORDS.slice(3, 6).join(' ')],
      [{ note: ABBREV_PHRASE }, ABBREV_WORDS.slice(3, 6).join(' ')],
      [{ note: `trước ${PHRASE} sau` }, FRAG],
      [{ meta: { item: { value: PHRASE } } }, FRAG],
      [{ note: title }, title.split(' ').slice(3, 6).join(' ')],
      [{ note: PHRASE.toUpperCase() }, FRAG.toUpperCase()],
      [{ note: WORDS.join(', ') }, WORDS.slice(3, 6).join(', ')],
      [{ note: WORDS.join(',') }, WORDS.slice(3, 6).join(',')],
      [{ note: WORDS.join('\n') }, WORDS.slice(3, 6).join('\n')],
      [{ note: WORDS.join('\t') }, WORDS.slice(3, 6).join('\t')],
      [{ note: WORDS.join('  ') }, WORDS.slice(3, 6).join('  ')],
      [{ note: WORDS.join('\u00a0') }, WORDS.slice(3, 6).join('\u00a0')],
      [{ note: `"${PHRASE}"` }, FRAG],
      [{ note: `(${PHRASE})` }, FRAG],
      // Hai cụm nối nhau / cụm nằm sau từ wordlist lạ.
      [{ note: `${PHRASE} ${COIN_PHRASE}` }, FRAG],
      [{ note: `zoo ${PHRASE}` }, FRAG],
      // Mảng từ (đầy đủ + viết tắt) và container object/Map/
      // prototype.
      [{ note: WORDS }, WORDS[4]],
      [{ note: ABBREV_WORDS }, ABBREV_WORDS[4]],
      [{ items: ['lành tính', { note: WORDS }] }, WORDS[11]],
      [{ data: new Map<string, unknown>([['note', PHRASE]]) }, FRAG],
      [Object.assign(Object.create({ note: PHRASE }), { px: 0 }), FRAG],
    ];
    for (const [payload, fragment] of cases) {
      expectBlocked(payload, fragment);
    }
    const fn = Object.assign(() => null, { note: PHRASE });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(FRAG);

    // Đảo ngược toàn cụm vẫn bị chặn qua cách đọc thay thế.
    const reversed = [...PHRASE].reverse().join('');
    expectBlocked({ note: reversed }, [...FRAG].reverse().join(''));

    // Strip thay toàn cụm, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${PHRASE} sau limit=100`,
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
    // Mảng từ: phần tử thuộc cụm null hóa, field anh em giữ.
    const strippedArray = stripPayload({
      note: WORDS,
      px: 0,
      label: 'lành tính',
    }) as { note: unknown[]; px: number; label: string };
    expect(strippedArray.note).toEqual(Array<null>(16).fill(null));
    expect(strippedArray.px).toBe(0);
    expect(strippedArray.label).toBe('lành tính');
    expect(
      QcItemSchema.safeParse({
        Id: 1,
        Name: 'A',
        data: { note: PHRASE },
      }).success,
    ).toBe(false);
  }, 60_000);

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML/tách field bị chặn', () => {
    const wordFields = Object.fromEntries(
      WORDS.map((word, i) => [`word${i + 1}`, word]),
    );
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: PHRASE }) }, FRAG],
      // Khóa trùng: cụm trước, lành tính sau che bản parse.
      [
        { data: `{"note":${JSON.stringify(PHRASE)},"note":"lành tính"}` },
        FRAG,
      ],
      [{ data: `{'note':'${PHRASE}','note':'lành tính'}` }, FRAG],
      [{ data: b64(PHRASE) }, FRAG],
      [{ data: b64(JSON.stringify({ note: PHRASE })) }, FRAG],
      [{ data: `note: |\n  ${WORDS.join('\n  ')}\npx: 0\n` },
        WORDS.slice(3, 6).join('\n  ')],
      [{ data: `note=${encodeURIComponent(PHRASE)}&px=0` }, FRAG],
      [{ data: `<note>${PHRASE}</note>` }, FRAG],
      [
        { data: `<a href="?v=${encodeURIComponent(PHRASE)}">xem</a>` },
        FRAG,
      ],
      [{ data: `dán nhầm cụm: ${PHRASE} vào nhật ký` }, FRAG],
      // Tách field: từng từ một field, hoặc hai nửa note1/note2.
      [{ meta: wordFields }, WORDS[4]],
      [
        {
          note1: WORDS.slice(0, 8).join(' '),
          note2: WORDS.slice(8).join(' '),
        },
        WORDS[4],
      ],
    ];
    for (const [payload, fragment] of cases) {
      expectBlocked(payload, fragment);
    }
  }, 60_000);

  it('sai checksum/văn xuôi/nhắc định dạng không chặn oan', () => {
    const guid = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6'].join(
      '-',
    );
    // Đổi từ cuối: syndrome ngoài {0,2,4,6} của coin 0..3 và
    // không cửa sổ con nào bị scanner vòng 57/64 bắt hộ.
    const brokenIndices = [...INDICES];
    for (let index = 0; index < POOL.length; index += 1) {
      const candidate = [...INDICES.slice(0, 15), index];
      if (
        index !== INDICES[15] &&
        ![0, 2, 4, 6].includes(polyseedSyndrome(candidate)) &&
        noPriorScannerWindow(candidate)
      ) {
        brokenIndices[15] = index;
        break;
      }
    }
    expect([0, 2, 4, 6]).not.toContain(polyseedSyndrome(brokenIndices));
    const brokenWords = brokenIndices.map((index) => POOL[index]);

    const benignCases: unknown[] = [
      // Nhắc tên định dạng không kèm cụm từ.
      { note: 'Polyseed gồm 16 từ, từ đầu là checksum GF(2048)' },
      { note: 'Monero legacy mnemonic gồm 25 từ, từ cuối là checksum' },
      { note: 'hướng dẫn sao lưu ví bằng cụm từ khôi phục an toàn' },
      // Sai checksum / thiếu từ / lặp một từ / dãy đầu wordlist.
      { note: brokenWords.join(' ') },
      { note: WORDS.slice(0, 15).join(' ') },
      { note: Array<string>(16).fill('abandon').join(' ') },
      { note: Array<string>(16).fill('zoo').join(' ') },
      { note: POOL.slice(0, 16).join(' ') },
      { note: brokenWords },
      { note: WORDS.slice(0, 15) },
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
      // Metadata Polyseed và khóa nghiệp vụ gần tên.
      {
        polyseedEnabled: true,
        polyseedWordCount: 16,
        mnemonicLength: 16,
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
    const hidden = hide({ note: PHRASE, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(
      FRAG,
    );
    expect(hasNonNullSecretField({ meta: { note: PHRASE } })).toBe(true);
    // ownKeys giấu từ cuối khi word1..word15 hiện: probe trực
    // tiếp tên mảnh còn thiếu bắt cụm tách field.
    const wordFields = Object.fromEntries(
      WORDS.map((word, i) => [`word${i + 1}`, word]),
    );
    const hiddenLastWord = hide(
      wordFields,
      WORDS.slice(0, 15).map((_, i) => `word${i + 1}`),
    );
    expect(hasNonNullSecretField({ meta: hiddenLastWord })).toBe(true);
    expect(
      JSON.stringify(stripPayload({ meta: hiddenLastWord })),
    ).not.toContain(WORDS[4]);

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
        meta: { note: PHRASE },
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
        rows: rows.map((r, i) => (i === 99 ? { ...r, note: PHRASE } : r)),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [
          {
            Id: 'l1',
            Description: `cụm: ${PHRASE} dán nhầm vào nhật ký`,
          },
        ],
        total: 1,
        page: 1,
        records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(FRAG);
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
              meta: { note: PHRASE },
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
