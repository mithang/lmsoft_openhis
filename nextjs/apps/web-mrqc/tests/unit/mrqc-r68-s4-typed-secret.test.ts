import { createHash, createHmac, pbkdf2Sync } from 'node:crypto';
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
 * mrqc vòng 68 S4 — mnemonic TON trần (residual vòng
 * 57/63/64/65/66/67): cụm 24 từ trên wordlist BIP39 tiếng
 * Anh nhưng không checksum BIP39 — entropy là
 * HMAC-SHA512(key=cụm, msg=mật khẩu TON hoặc rỗng), tính
 * hợp lệ nằm ở byte đầu PBKDF2-HMAC-SHA512(entropy, salt
 * "TON seed version", 390 vòng) bằng 0 (cụm không mật
 * khẩu) hoặc byte đầu PBKDF2(entropy, salt "TON fast seed
 * version", 1 vòng) bằng 1 (dấu cụm có mật khẩu). Scanner
 * BIP39 vòng 57/Electrum vòng 64 chỉ bắt trùng hợp checksum/
 * tiền tố nên cụm nằm dưới khóa lành tính/giữa văn xuôi
 * từng lọt nguyên vẹn; lộ cụm là khôi phục được khóa
 * Ed25519 của ví TON (Telegram). Nay fail-closed mọi cửa
 * (guard/strip/schema, JSON trùng khóa/base64/một-nháy,
 * YAML/query/XML/văn xuôi, mảng từ, tách field
 * word1..word24/note1-note2, Map/prototype/function, Proxy
 * giấu note) theo đúng đặc tả TON. Sai byte kiểm chứng,
 * 23 từ thiếu một từ, abandon lặp 24, dãy đầu wordlist,
 * nhắc tên TON, văn xuôi Anh/Việt, metadata tonEnabled,
 * CCCD/GUID, GetAppToken Token JWT + MustChangePassword,
 * lưới người dùng limit=100, nhật ký lành tính và
 * []/0/null/false giữ nguyên. Fixture sinh tại chỗ từ pool
 * 128 từ đầu wordlist công khai + HMAC/PBKDF2 tính lúc
 * chạy, đồng thời ép cụm không chứa cửa sổ BIP39/Electrum
 * hợp lệ lồng bên trong và bản sai byte kiểm chứng cũng
 * vậy; chạy đỏ trước khi sửa chứng minh scanner vòng trước
 * không bắt hộ, không commit cụm dạng thật. Residual:
 * Electrum cũ pre-2.0 12/24 từ wordlist 1626 riêng không
 * checksum (mọi dãy 12 từ thuộc list đều hợp lệ nên chặn
 * trần sẽ chặn oan văn xuôi tiếng Anh phổ thông), TON khác
 * 24 từ, wordlist phi-Anh, dạng đánh số 1. word 2. word,
 * cột mnemonic trong bảng cột–hàng mỗi từ một ô, cụm sai
 * byte kiểm chứng gõ nhầm một từ.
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

// Pool 128 từ đầu wordlist BIP39 tiếng Anh (chỉ số 0..127,
// danh sách công khai) để sinh cụm tổng hợp tại chỗ.
const POOL =
  'abandon ability able about above absent absorb abstract absurd abuse access accident account accuse achieve acid acoustic acquire across act action actor actress actual adapt add addict address adjust admit adult advance advice aerobic affair afford afraid again age agent agree ahead aim air airport aisle alarm album alcohol alert alien all alley allow almost alone alpha already also alter always amateur amazing among amount amused analyst anchor ancient anger angle angry animal ankle announce annual another answer antenna antique anxiety any apart apology appear apple approve april arch arctic area arena argue arm armed armor army around arrange arrest arrive arrow art artefact artist artwork ask aspect assault asset assist assume asthma athlete atom attack attend attitude attract auction audit august aunt author auto autumn average avocado'.split(
    ' ',
  );

/** Entropy TON: HMAC-SHA512(key=cụm, msg=mật khẩu rỗng). */
function tonEntropy(words: readonly string[]): Buffer {
  return createHmac('sha512', words.join(' ')).update('').digest();
}

/** Byte kiểm chứng cụm không mật khẩu bằng 0. */
function tonBasicValid(words: readonly string[]): boolean {
  return (
    pbkdf2Sync(tonEntropy(words), 'TON seed version', 390, 64, 'sha512')[0] ===
    0
  );
}

/** Dấu cụm có mật khẩu: byte kiểm chứng nhanh bằng 1. */
function tonMarkerValid(words: readonly string[]): boolean {
  return (
    pbkdf2Sync(tonEntropy(words), 'TON fast seed version', 1, 64, 'sha512')[0] ===
    1
  );
}

function tonValid(words: readonly string[]): boolean {
  return (
    words.length === 24 &&
    !words.every((word) => word === words[0]) &&
    (tonBasicValid(words) || tonMarkerValid(words))
  );
}

/** Checksum BIP39 (entropy BE + SHA-256) cho cửa sổ con. */
function bip39Valid(indices: readonly number[]): boolean {
  const totalBits = indices.length * 11;
  const entropyBits = (totalBits * 32) / 33;
  const entropy = Buffer.alloc(entropyBits / 8);
  let pos = 0;
  for (const index of indices) {
    for (let bit = 10; bit >= 0; bit -= 1) {
      if (pos < entropyBits && ((index >> bit) & 1) === 1) {
        entropy[pos >> 3] |= 1 << (7 - (pos & 7));
      }
      pos += 1;
    }
  }
  const checksumBits = totalBits - entropyBits;
  const expected =
    createHash('sha256').update(entropy).digest()[0] >>
    (8 - checksumBits);
  return (indices[indices.length - 1] & ((1 << checksumBits) - 1)) ===
    expected;
}

/** Tiền tố phiên bản Electrum cho cửa sổ con. */
function electrumValid(words: readonly string[]): boolean {
  const digest = createHmac('sha512', 'Seed version')
    .update(words.join(' '))
    .digest();
  return (
    digest[0] === 0x01 || (digest[0] === 0x10 && digest[1] >> 4 <= 2)
  );
}

function wordOf(index: number): string {
  return index === 2047 ? 'zoo' : POOL[index];
}

/** Không cửa sổ BIP39/Electrum hợp lệ nào lồng trong dãy. */
function noNestedWindow(indices: readonly number[]): boolean {
  for (const count of [24, 21, 18, 15, 12]) {
    for (let at = 0; at + count <= indices.length; at += 1) {
      const window = indices.slice(at, at + count);
      if (bip39Valid(window)) return false;
      if (electrumValid(window.map(wordOf))) return false;
    }
  }
  return true;
}

/**
 * Cụm tổng hợp: 24 từ theo cấp số nhân modulo pool, duyệt
 * hạt giống tới khi byte kiểm chứng TON khớp yêu cầu (cụm
 * thường/cụm dấu mật khẩu), cụm/bản sai byte/bản thiếu từ/
 * dãy có từ lạ đứng trước đều không chứa cửa sổ BIP39/
 * Electrum hợp lệ nào.
 */
function synthPhrase(
  kind: 'basic' | 'marker',
): { indices: number[]; broken: number[] } {
  for (let step = 37; step < 128; step += 16) {
    for (let offset = 67; offset < 67 + 8192; offset += 1) {
      const indices = Array.from({ length: 24 }, (_, i) =>
        ((i + 1) * step + offset) % POOL.length,
      );
      if (new Set(indices).size <= 18) continue;
      const words = indices.map((index) => POOL[index]);
      if (kind === 'basic' && !tonBasicValid(words)) continue;
      if (
        kind === 'marker' &&
        !(tonMarkerValid(words) && !tonBasicValid(words))
      ) {
        continue;
      }
      const outsider = POOL.findIndex((_, i) => !indices.includes(i));
      if (outsider < 0) continue;
      const broken = [...indices.slice(0, 23), outsider];
      if (tonValid(broken.map((index) => POOL[index]))) continue;
      if (!noNestedWindow(indices)) continue;
      if (!noNestedWindow(broken)) continue;
      if (!noNestedWindow(indices.slice(0, 23))) continue;
      if (!noNestedWindow([2047, ...indices])) continue;
      return { indices, broken };
    }
  }
  throw new Error('không sinh được cụm tổng hợp');
}

const { indices: INDICES, broken: BROKEN } = synthPhrase('basic');
const WORDS = INDICES.map((index) => POOL[index]);
const PHRASE = WORDS.join(' ');
const FRAG = WORDS.slice(3, 6).join(' ');
const MARKER_WORDS = synthPhrase('marker').indices.map(
  (index) => POOL[index],
);
const MARKER_PHRASE = MARKER_WORDS.join(' ');
const MARKER_FRAG = MARKER_WORDS.slice(3, 6).join(' ');

describe('mrqc r68 s4 — mnemonic TON trần', () => {
  it('fixture đúng đặc tả TON, không cửa sổ lồng', () => {
    expect(POOL).toHaveLength(128);
    expect(new Set(POOL).size).toBe(128);
    expect([...POOL].sort()).toEqual(POOL);
    expect(WORDS).toHaveLength(24);
    expect(tonBasicValid(WORDS)).toBe(true);
    expect(tonValid(BROKEN.map((index) => POOL[index]))).toBe(false);
    expect(tonMarkerValid(MARKER_WORDS)).toBe(true);
    expect(tonBasicValid(MARKER_WORDS)).toBe(false);
    expect(new Set(WORDS).size).toBeGreaterThan(18);
    expect(noNestedWindow(INDICES)).toBe(true);
  }, 60_000);

  it('cụm 24 từ, mọi ngăn cách/container bị chặn', () => {
    const title = WORDS
      .map((word) => word[0].toUpperCase() + word.slice(1))
      .join(' ');
    const cases: Array<[unknown, string]> = [
      [{ note: PHRASE }, FRAG],
      [{ note: MARKER_PHRASE }, MARKER_FRAG],
      [{ note: `trước ${PHRASE} sau` }, FRAG],
      [{ meta: { item: { value: PHRASE } } }, FRAG],
      [{ note: title }, title.split(' ').slice(3, 6).join(' ')],
      [{ note: PHRASE.toUpperCase() }, FRAG.toUpperCase()],
      [{ note: WORDS.join(', ') }, WORDS.slice(3, 6).join(', ')],
      [{ note: WORDS.join(',') }, WORDS.slice(3, 6).join(',')],
      [{ note: WORDS.join('\n') }, WORDS.slice(3, 6).join('\n')],
      [{ note: WORDS.join('\t') }, WORDS.slice(3, 6).join('\t')],
      [{ note: WORDS.join('  ') }, WORDS.slice(3, 6).join('  ')],
      [{ note: WORDS.join(' ') }, WORDS.slice(3, 6).join(' ')],
      [{ note: `"${PHRASE}"` }, FRAG],
      [{ note: `(${PHRASE})` }, FRAG],
      [{ note: `zoo ${PHRASE}` }, FRAG],
      [{ note: WORDS }, WORDS[4]],
      [{ note: MARKER_WORDS }, MARKER_WORDS[4]],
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
    expect(strippedArray.note).toEqual(Array<null>(24).fill(null));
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
          note1: WORDS.slice(0, 12).join(' '),
          note2: WORDS.slice(12).join(' '),
        },
        WORDS[4],
      ],
    ];
    for (const [payload, fragment] of cases) {
      expectBlocked(payload, fragment);
    }
  }, 60_000);

  it('sai byte kiểm chứng/văn xuôi/nhắc định dạng không chặn oan', () => {
    const guid = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6'].join(
      '-',
    );
    const brokenWords = BROKEN.map((index) => POOL[index]);
    const benignCases: unknown[] = [
      // Nhắc tên định dạng không kèm cụm từ.
      { note: 'TON mnemonic gồm 24 từ, byte kiểm chứng ở đầu seed' },
      { note: 'hướng dẫn sao lưu ví bằng cụm từ khôi phục an toàn' },
      // Sai byte kiểm chứng / thiếu một từ / lặp một từ /
      // dãy đầu wordlist.
      { note: brokenWords.join(' ') },
      { note: WORDS.slice(0, 23).join(' ') },
      { note: Array<string>(24).fill('abandon').join(' ') },
      { note: POOL.slice(0, 24).join(' ') },
      { note: brokenWords },
      { note: WORDS.slice(0, 23) },
      // Văn xuôi tiếng Anh/tiếng Việt, nhãn nghiệp vụ.
      {
        note:
          'the patient was admitted to the hospital with severe chest ' +
          'pain and high fever during the night shift for observation ' +
          'and further treatment by the attending physician on duty',
      },
      {
        note:
          'Bệnh nhân nhập viện vì đau ngực, bác sĩ chỉ định xét nghiệm ' +
          'máu và chụp X-quang phổi thẳng vào sáng hôm sau',
      },
      // Metadata TON và khóa nghiệp vụ gần tên.
      {
        tonEnabled: true,
        tonWordCount: 24,
        mnemonicLength: 24,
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
    // ownKeys giấu từ cuối khi word1..word23 hiện: probe trực
    // tiếp tên mảnh còn thiếu bắt cụm tách field.
    const wordFields = Object.fromEntries(
      WORDS.map((word, i) => [`word${i + 1}`, word]),
    );
    const hiddenLastWord = hide(
      wordFields,
      WORDS.slice(0, 23).map((_, i) => `word${i + 1}`),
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
