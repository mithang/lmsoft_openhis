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
 * mrqc vòng 64 S4 — mnemonic Electrum trần (residual vòng
 * 57/63): cụm 12 từ (hoặc 24 từ) thuộc wordlist tiếng Anh
 * 2048 từ dùng chung BIP39 nhưng KHÔNG có checksum BIP39 —
 * tính hợp lệ nằm ở tiền tố phiên bản của
 * HMAC-SHA512(key="Seed version", cụm đã chuẩn hóa):
 * 01 standard, 100 segwit, 101 2FA, 102 2FA segwit. Cụm
 * Electrum thật gần như luôn sai checksum BIP39 nên scanner
 * vòng 57 và share SLIP-0039 vòng 63 đều bỏ qua, nằm dưới
 * khóa lành tính/giữa văn xuôi từng lọt nguyên vẹn; lộ cụm
 * là dẫn xuất được toàn bộ khóa ví. Nay fail-closed mọi cửa
 * (guard/strip/schema, JSON trùng khóa/base64/một-nháy,
 * YAML/query/XML/văn xuôi, mảng từ, tách field word1..word12/
 * note1-note2, Map/prototype/function, Proxy giấu note) theo
 * đúng đặc tả Electrum. Cụm sai tiền tố phiên bản đồng thời
 * sai checksum BIP39, 11 từ, nhắc tên Electrum/Monero, văn
 * xuôi Anh/Việt, metadata electrumEnabled, CCCD/GUID,
 * GetAppToken Token JWT + MustChangePassword, lưới người
 * dùng limit=100, nhật ký lành tính và []/0/null/false giữ
 * nguyên. Fixture sinh tại chỗ từ pool 136 từ đầu wordlist
 * công khai + tiền tố HMAC tính lúc chạy, đồng thời ép sai
 * checksum BIP39 để chứng minh không phải scanner vòng 57
 * bắt hộ, không commit cụm dạng thật. Residual: mnemonic
 * Monero 25/13 từ (wordlist 1626 từ riêng, checksum CRC32),
 * Electrum cũ pre-2.0 12/24 từ cùng wordlist 1626 không
 * checksum, wordlist phi-Anh, dạng đánh số 1. word 2. word,
 * cột mnemonic trong bảng cột–hàng mỗi từ một ô.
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

// Pool 136 từ đầu wordlist BIP39/Electrum tiếng Anh (chỉ số
// 0..135, danh sách công khai) để sinh cụm tổng hợp tại chỗ.
const POOL =
  'abandon ability able about above absent absorb abstract absurd abuse access accident account accuse achieve acid acoustic acquire across act action actor actress actual adapt add addict address adjust admit adult advance advice aerobic affair afford afraid again age agent agree ahead aim air airport aisle alarm album alcohol alert alien all alley allow almost alone alpha already also alter always amateur amazing among amount amused analyst anchor ancient anger angle angry animal ankle announce annual another answer antenna antique anxiety any apart apology appear apple approve april arch arctic area arena argue arm armed armor army around arrange arrest arrive arrow art artefact artist artwork ask aspect assault asset assist assume asthma athlete atom attack attend attitude attract auction audit august aunt author auto autumn average avocado avoid awake aware away awesome awful awkward axis'.split(
    ' ',
  );

function electrumPrefix(words: readonly string[]): string {
  return createHmac('sha512', 'Seed version')
    .update(words.join(' '))
    .digest('hex')
    .slice(0, 3);
}

function electrumValid(words: readonly string[]): boolean {
  const prefix = electrumPrefix(words);
  return (
    prefix.startsWith('01') ||
    prefix === '100' ||
    prefix === '101' ||
    prefix === '102'
  );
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

/**
 * Cụm tổng hợp: các từ đầu theo công thức xác định trên
 * pool, hai từ cuối duyệt trên pool để tiền tố HMAC khớp
 * đúng họ phiên bản yêu cầu, checksum BIP39 sai (không bị
 * scanner vòng 57 bắt hộ) và cửa sổ 12 từ đầu của cụm 24
 * từ không tự hợp lệ (strip phải thay toàn cụm).
 */
function synthPhrase(
  wordCount: number,
  prefix: string,
  seed: number,
): string[] {
  const base = Array.from(
    { length: wordCount },
    (_, i) => (i * 37 + seed) % POOL.length,
  );
  for (let a = 0; a < POOL.length; a += 1) {
    for (let b = 0; b < POOL.length; b += 1) {
      const indices = [...base];
      indices[wordCount - 2] = a;
      indices[wordCount - 1] = b;
      const words = indices.map((index) => POOL[index]);
      const actual = electrumPrefix(words);
      const prefixOk =
        prefix === '01' ? actual.startsWith('01') : actual === prefix;
      if (!prefixOk || bip39ChecksumValid(indices)) continue;
      if (new Set(words).size <= (wordCount === 12 ? 8 : 16)) continue;
      if (
        wordCount === 24 &&
        (electrumValid(words.slice(0, 12)) ||
          bip39ChecksumValid(indices.slice(0, 12)))
      ) {
        continue;
      }
      return words;
    }
  }
  throw new Error('không sinh được cụm tổng hợp');
}

const WORDS_STD = synthPhrase(12, '01', 64);
const PHRASE_STD = WORDS_STD.join(' ');
const FRAG_STD = WORDS_STD.slice(3, 6).join(' ');
const WORDS_SEGWIT = synthPhrase(12, '100', 65);
const PHRASE_SEGWIT = WORDS_SEGWIT.join(' ');
const WORDS_2FA = synthPhrase(12, '101', 66);
const PHRASE_2FA = WORDS_2FA.join(' ');
const WORDS_2FA_SEGWIT = synthPhrase(12, '102', 67);
const PHRASE_2FA_SEGWIT = WORDS_2FA_SEGWIT.join(' ');
const WORDS24 = synthPhrase(24, '100', 68);
const PHRASE24 = WORDS24.join(' ');
const FRAG24 = WORDS24.slice(10, 13).join(' ');

describe('mrqc r64 s4 — mnemonic Electrum trần', () => {
  it('fixture đúng đặc tả Electrum, sai checksum BIP39', () => {
    expect(POOL).toHaveLength(136);
    expect(new Set(POOL).size).toBe(136);
    expect(electrumPrefix(WORDS_STD).startsWith('01')).toBe(true);
    expect(electrumPrefix(WORDS_SEGWIT)).toBe('100');
    expect(electrumPrefix(WORDS_2FA)).toBe('101');
    expect(electrumPrefix(WORDS_2FA_SEGWIT)).toBe('102');
    expect(WORDS24).toHaveLength(24);
    expect(electrumPrefix(WORDS24)).toBe('100');
    for (const words of [
      WORDS_STD,
      WORDS_SEGWIT,
      WORDS_2FA,
      WORDS_2FA_SEGWIT,
      WORDS24,
    ]) {
      // Sai checksum BIP39: scanner vòng 57 không bắt hộ.
      expect(
        bip39ChecksumValid(words.map((word) => POOL.indexOf(word))),
      ).toBe(false);
      expect(new Set(words).size).toBeGreaterThan(8);
    }
  }, 60_000);

  it('cụm 12/24 từ mọi họ phiên bản, mọi ngăn cách bị chặn', () => {
    const title = WORDS_STD
      .map((word) => word[0].toUpperCase() + word.slice(1))
      .join(' ');
    const cases: Array<[unknown, string]> = [
      [{ note: PHRASE_STD }, FRAG_STD],
      [{ note: PHRASE_SEGWIT }, WORDS_SEGWIT.slice(3, 6).join(' ')],
      [{ note: PHRASE_2FA }, WORDS_2FA.slice(3, 6).join(' ')],
      [
        { note: PHRASE_2FA_SEGWIT },
        WORDS_2FA_SEGWIT.slice(3, 6).join(' '),
      ],
      [{ note: PHRASE24 }, FRAG24],
      [{ note: `trước ${PHRASE_STD} sau` }, FRAG_STD],
      [{ meta: { item: { value: PHRASE_SEGWIT } } },
        WORDS_SEGWIT.slice(3, 6).join(' ')],
      [{ note: title }, title.split(' ').slice(3, 6).join(' ')],
      [{ note: PHRASE_STD.toUpperCase() }, FRAG_STD.toUpperCase()],
      [{ note: WORDS_STD.join(', ') }, WORDS_STD.slice(3, 6).join(', ')],
      [{ note: WORDS_STD.join(',') }, WORDS_STD.slice(3, 6).join(',')],
      [{ note: WORDS_STD.join('\n') }, WORDS_STD.slice(3, 6).join('\n')],
      [{ note: WORDS_STD.join('\t') }, WORDS_STD.slice(3, 6).join('\t')],
      [{ note: WORDS_STD.join('  ') }, WORDS_STD.slice(3, 6).join('  ')],
      [{ note: WORDS_STD.join('\u00a0') }, WORDS_STD.slice(3, 6).join('\u00a0')],
      [{ note: `"${PHRASE_STD}"` }, FRAG_STD],
      [{ note: `(${PHRASE_STD})` }, FRAG_STD],
      // Hai cụm nối nhau / cụm nằm sau từ wordlist lạ.
      [{ note: `${PHRASE_STD} ${PHRASE_SEGWIT}` }, FRAG_STD],
      [{ note: `zoo ${PHRASE_STD}` }, FRAG_STD],
      // Mảng từ và container object/Map/prototype.
      [{ note: WORDS_STD }, WORDS_STD[4]],
      [{ items: ['lành tính', { note: WORDS24 }] }, WORDS24[11]],
      [{ data: new Map<string, unknown>([['note', PHRASE_STD]]) },
        FRAG_STD],
      [Object.assign(Object.create({ note: PHRASE_STD }), { px: 0 }),
        FRAG_STD],
    ];
    for (const [payload, fragment] of cases) {
      expectBlocked(payload, fragment);
    }
    const fn = Object.assign(() => null, { note: PHRASE_STD });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(
      FRAG_STD,
    );

    // Đảo ngược toàn cụm vẫn bị chặn qua cách đọc thay thế.
    const reversed = [...PHRASE_STD].reverse().join('');
    expectBlocked({ note: reversed }, [...FRAG_STD].reverse().join(''));

    // Strip thay toàn cụm, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${PHRASE24} sau limit=100`,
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
      note: WORDS_STD,
      px: 0,
      label: 'lành tính',
    }) as { note: unknown[]; px: number; label: string };
    expect(strippedArray.note).toEqual(Array<null>(12).fill(null));
    expect(strippedArray.px).toBe(0);
    expect(strippedArray.label).toBe('lành tính');
    expect(
      QcItemSchema.safeParse({
        Id: 1,
        Name: 'A',
        data: { note: PHRASE_STD },
      }).success,
    ).toBe(false);
  }, 60_000);

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML/tách field bị chặn', () => {
    const wordFields = Object.fromEntries(
      WORDS_STD.map((word, i) => [`word${i + 1}`, word]),
    );
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: PHRASE_STD }) }, FRAG_STD],
      // Khóa trùng: cụm trước, lành tính sau che bản parse.
      [
        { data: `{"note":${JSON.stringify(PHRASE_STD)},"note":"lành tính"}` },
        FRAG_STD,
      ],
      [{ data: `{'note':'${PHRASE_STD}','note':'lành tính'}` }, FRAG_STD],
      [{ data: b64(PHRASE_STD) }, FRAG_STD],
      [{ data: b64(JSON.stringify({ note: PHRASE_STD })) }, FRAG_STD],
      [{ data: `note: |\n  ${WORDS_STD.join('\n  ')}\npx: 0\n` },
        WORDS_STD.slice(3, 6).join('\n  ')],
      [{ data: `note=${encodeURIComponent(PHRASE_STD)}&px=0` }, FRAG_STD],
      [{ data: `<note>${PHRASE_STD}</note>` }, FRAG_STD],
      [
        { data: `<a href="?v=${encodeURIComponent(PHRASE_STD)}">xem</a>` },
        FRAG_STD,
      ],
      [{ data: `dán nhầm cụm: ${PHRASE24} vào nhật ký` }, FRAG24],
      // Tách field: từng từ một field, hoặc hai nửa note1/note2.
      [{ meta: wordFields }, WORDS_STD[4]],
      [
        {
          note1: WORDS_STD.slice(0, 6).join(' '),
          note2: WORDS_STD.slice(6).join(' '),
        },
        WORDS_STD[4],
      ],
      [
        {
          part1: WORDS24.slice(0, 12).join(' '),
          part2: WORDS24.slice(12).join(' '),
        },
        WORDS24[11],
      ],
    ];
    for (const [payload, fragment] of cases) {
      expectBlocked(payload, fragment);
    }
  }, 60_000);

  it('sai tiền tố/văn xuôi/nhắc định dạng không chặn oan', () => {
    const guid = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6'].join(
      '-',
    );
    // Đổi từ cuối: sai cả tiền tố Electrum lẫn checksum BIP39.
    const brokenWords = [...WORDS_STD];
    for (const word of POOL) {
      const candidate = [...WORDS_STD.slice(0, 11), word];
      if (
        word !== WORDS_STD[11] &&
        !electrumValid(candidate) &&
        !bip39ChecksumValid(candidate.map((w) => POOL.indexOf(w)))
      ) {
        brokenWords[11] = word;
        break;
      }
    }
    expect(electrumValid(brokenWords)).toBe(false);

    const benignCases: unknown[] = [
      // Nhắc tên định dạng không kèm cụm từ.
      { note: 'Electrum seed gồm 12 từ, tiền tố phiên bản 01 hoặc 100' },
      { note: 'Monero mnemonic gồm 25 từ, từ cuối là checksum CRC32' },
      { note: 'hướng dẫn sao lưu ví bằng cụm từ khôi phục an toàn' },
      // Sai tiền tố / thiếu từ / lặp một từ / dãy đầu wordlist.
      { note: brokenWords.join(' ') },
      { note: WORDS_STD.slice(0, 11).join(' ') },
      { note: Array<string>(12).fill('abandon').join(' ') },
      { note: Array<string>(12).fill('zoo').join(' ') },
      { note: POOL.slice(0, 12).join(' ') },
      { note: POOL.slice(0, 24).join(' ') },
      { note: brokenWords },
      { note: WORDS_STD.slice(0, 11) },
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
      // Metadata Electrum và khóa nghiệp vụ gần tên.
      {
        electrumEnabled: true,
        electrumSeedLength: 12,
        mnemonicLength: 12,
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
    const hidden = hide({ note: PHRASE_STD, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(
      FRAG_STD,
    );
    expect(hasNonNullSecretField({ meta: { note: PHRASE_STD } })).toBe(true);
    // ownKeys giấu từ cuối khi word1..word11 hiện: probe trực
    // tiếp tên mảnh còn thiếu bắt cụm tách field.
    const wordFields = Object.fromEntries(
      WORDS_STD.map((word, i) => [`word${i + 1}`, word]),
    );
    const hiddenLastWord = hide(
      wordFields,
      WORDS_STD.slice(0, 11).map((_, i) => `word${i + 1}`),
    );
    expect(hasNonNullSecretField({ meta: hiddenLastWord })).toBe(true);
    expect(
      JSON.stringify(stripPayload({ meta: hiddenLastWord })),
    ).not.toContain(WORDS_STD[4]);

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
        meta: { note: PHRASE_STD },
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
        rows: rows.map((r, i) => (i === 99 ? { ...r, note: PHRASE_STD } : r)),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [
          {
            Id: 'l1',
            Description: `cụm: ${PHRASE_STD} dán nhầm vào nhật ký`,
          },
        ],
        total: 1,
        page: 1,
        records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(FRAG_STD);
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
              meta: { note: PHRASE_STD },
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
