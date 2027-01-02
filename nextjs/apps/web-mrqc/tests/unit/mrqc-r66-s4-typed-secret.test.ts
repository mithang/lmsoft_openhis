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
 * mrqc vòng 66 S4 — mnemonic Monero legacy trần (residual
 * vòng 57/63/64/65): cụm 25 từ (24 từ dữ liệu mã hóa khóa
 * chi tiêu 32 byte theo nhóm 3 từ = 4 byte little-endian
 * trên wordlist tiếng Anh 1626 từ riêng, từ thứ 25 là
 * checksum CRC32 của chuỗi tiền tố 3 ký tự của 24 từ dữ
 * liệu modulo 24 chọn lại một từ trong cụm) và cụm 13 từ
 * MyMonero (12 từ dữ liệu + checksum modulo 12). Wordlist
 * khác BIP39 nên scanner vòng 57/63/64/65 đều bỏ qua, nằm
 * dưới khóa lành tính/giữa văn xuôi từng lọt nguyên vẹn;
 * lộ cụm là khôi phục được khóa chi tiêu. Nay fail-closed
 * mọi cửa (guard/strip/schema, JSON trùng khóa/base64/
 * một-nháy, YAML/query/XML/văn xuôi, mảng từ, tách field
 * word1..word25/note1-note2, Map/prototype/function,
 * Proxy giấu note, dạng tiền tố 3 ký tự mà ví chấp nhận
 * khi khôi phục) theo đúng đặc tả legacy (mọi từ thuộc
 * wordlist, mỗi nhóm 3 từ giải ra số < 2^32, checksum
 * CRC32 khớp). Sai checksum, 24 từ thiếu checksum, abbey
 * lặp 25 (khóa 0 placeholder), dãy đầu wordlist, nhắc tên
 * Monero/Polyseed, văn xuôi Anh/Việt, metadata
 * moneroEnabled, CCCD/GUID, GetAppToken Token JWT +
 * MustChangePassword, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên. Fixture sinh
 * tại chỗ từ pool 128 từ đầu wordlist công khai + CRC32
 * tính lúc chạy, đồng thời ép cụm không chứa cửa sổ 13
 * từ hợp lệ lồng bên trong và bản sai checksum không chứa
 * cửa sổ hợp lệ nào; chạy đỏ trước khi sửa chứng minh
 * scanner vòng trước không bắt hộ, không commit cụm dạng
 * thật. Residual: Electrum cũ pre-2.0 12 từ cùng wordlist
 * 1626 không checksum (chặn sẽ quá chặn văn xuôi), từ gõ
 * sai phần sau tiền tố 3 ký tự (ví vẫn khôi phục theo
 * tiền tố), wordlist phi-Anh, dạng đánh số 1. word 2.
 * word, cột mnemonic trong bảng cột–hàng mỗi từ một ô.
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

// Pool 128 từ đầu wordlist Monero legacy tiếng Anh (chỉ số
// 0..127, danh sách công khai) để sinh cụm tổng hợp tại chỗ.
const POOL =
  'abbey abducts ability ablaze abnormal abort abrasive absorb abyss academy aces aching acidic acoustic acquire across actress acumen adapt addicted adept adhesive adjust adopt adrenalin adult adventure aerial afar affair afield afloat afoot afraid after against agenda aggravate agile aglow agnostic agony agreed ahead aided ailments aimless airport aisle ajar akin alarms album alchemy alerts algebra alkaline alley almost aloof alpine already also altitude alumni always amaze ambush amended amidst ammo amnesty among amply amused anchor android anecdote angled ankle annoyed answers antics anvil anxiety anybody apart apex aphid aplomb apology apply apricot aptitude aquarium arbitrary archer ardent arena argue arises army around arrow arsenic artistic ascend ashtray aside asked asleep aspire assorted asylum athlete atlas atom atrium attire auburn auctions audio august aunt austere autumn avatar avidly'.split(
    ' ',
  );

const WORDLIST_SIZE = 1626;

/** CRC32 IEEE của chuỗi ASCII (tiền tố từ Monero). */
function crc32(text: string): number {
  let crc = 0xffffffff;
  for (let i = 0; i < text.length; i += 1) {
    crc ^= text.charCodeAt(i);
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function prefixOf(index: number): string {
  // Chỉ số 1625 là từ cuối wordlist (zoom) dùng cho ca từ lạ
  // đứng trước cụm; các chỉ số còn lại nằm trong pool.
  return index === WORDLIST_SIZE - 1 ? 'zoo' : POOL[index].slice(0, 3);
}

/** Kiểm cụm theo đúng đặc tả Monero legacy (chỉ số từ). */
function moneroValid(indices: readonly number[]): boolean {
  const dataCount = indices.length - 1;
  if (dataCount !== 24 && dataCount !== 12) return false;
  const data = indices.slice(0, dataCount);
  if (data.every((index) => index === data[0])) return false;
  for (let at = 0; at < dataCount; at += 3) {
    const [w1, w2, w3] = data.slice(at, at + 3);
    const x =
      w1 +
      WORDLIST_SIZE * ((w2 - w1 + WORDLIST_SIZE) % WORDLIST_SIZE) +
      WORDLIST_SIZE ** 2 * ((w3 - w2 + WORDLIST_SIZE) % WORDLIST_SIZE);
    if (x >= 2 ** 32) return false;
  }
  const position =
    crc32(data.map((index) => prefixOf(index)).join('')) % dataCount;
  return indices[dataCount] === data[position];
}

function anyValidWindow(indices: readonly number[]): boolean {
  for (const count of [25, 13]) {
    for (let at = 0; at + count <= indices.length; at += 1) {
      if (moneroValid(indices.slice(at, at + count))) return true;
    }
  }
  return false;
}

/**
 * Cụm tổng hợp: từ dữ liệu theo cấp số nhân modulo pool
 * (bước lẻ nên mọi từ dữ liệu phân biệt), duyệt hạt giống
 * tới khi cụm hợp lệ, không chứa cửa sổ 13 từ hợp lệ lồng
 * bên trong, bản sai checksum và cửa sổ có từ lạ đứng
 * trước đều không hợp lệ.
 */
function synthPhrase(dataCount: number, seed: number): number[] {
  for (let step = 37; step < 128; step += 16) {
    for (let offset = seed; offset < seed + 512; offset += 1) {
      const data = Array.from(
        { length: dataCount },
        (_, i) => ((i + 1) * step + offset) % POOL.length,
      );
      const position =
        crc32(data.map((index) => prefixOf(index)).join('')) % dataCount;
      const indices = [...data, data[position]];
      if (!moneroValid(indices)) continue;
      // Không cửa sổ 13 từ hợp lệ nào ngoài chính cụm 13 từ.
      let nested = false;
      for (let at = 0; at + 13 <= indices.length; at += 1) {
        if (dataCount === 12 && at === 0) continue;
        if (moneroValid(indices.slice(at, at + 13))) nested = true;
      }
      if (nested) continue;
      // Bản sai checksum: từ cuối thay bằng từ ngoài cụm.
      const outsider = POOL.findIndex((_, i) => !data.includes(i));
      const broken = [...data, outsider];
      if (anyValidWindow(broken)) continue;
      // Từ lạ cuối wordlist đứng trước cụm không tạo cửa sổ
      // 13/25 hợp lệ nuốt mất đầu cụm khi strip.
      if (moneroValid([WORDLIST_SIZE - 1, ...indices.slice(0, 12)])) {
        continue;
      }
      if (
        dataCount === 24 &&
        moneroValid([WORDLIST_SIZE - 1, ...indices.slice(0, 24)])
      ) {
        continue;
      }
      return indices;
    }
  }
  throw new Error('không sinh được cụm tổng hợp');
}

const INDICES = synthPhrase(24, 66);
const WORDS = INDICES.map((index) => POOL[index]);
const PHRASE = WORDS.join(' ');
const FRAG = WORDS.slice(3, 6).join(' ');
const INDICES13 = synthPhrase(12, 67);
const WORDS13 = INDICES13.map((index) => POOL[index]);
const PHRASE13 = WORDS13.join(' ');
const FRAG13 = WORDS13.slice(3, 6).join(' ');
// Dạng tiền tố 3 ký tự mỗi từ (ví chấp nhận khi khôi phục).
const PREFIX_WORDS = WORDS.map((word) => word.slice(0, 3));
const PREFIX_PHRASE = PREFIX_WORDS.join(' ');

describe('mrqc r66 s4 — mnemonic Monero legacy trần', () => {
  it('fixture đúng đặc tả Monero legacy, không cửa sổ lồng', () => {
    expect(POOL).toHaveLength(128);
    expect(new Set(POOL).size).toBe(128);
    expect(new Set(POOL.map((word) => word.slice(0, 3))).size).toBe(128);
    expect([...POOL].sort()).toEqual(POOL);
    expect(WORDS).toHaveLength(25);
    expect(WORDS13).toHaveLength(13);
    expect(moneroValid(INDICES)).toBe(true);
    expect(moneroValid(INDICES13)).toBe(true);
    // Từ checksum lặp lại đúng một từ dữ liệu trong cụm.
    expect(WORDS.slice(0, 24)).toContain(WORDS[24]);
    expect(WORDS13.slice(0, 12)).toContain(WORDS13[12]);
    expect(new Set(WORDS).size).toBeGreaterThan(20);
    expect(new Set(WORDS13).size).toBeGreaterThan(10);
    // Tiền tố thật sự rút ngắn mọi từ pool (dài hơn 3 ký tự).
    expect(WORDS.every((word) => word.length > 3)).toBe(true);
  }, 60_000);

  it('cụm 25/13 từ, tiền tố 3 ký tự, mọi ngăn cách bị chặn', () => {
    const title = WORDS
      .map((word) => word[0].toUpperCase() + word.slice(1))
      .join(' ');
    const cases: Array<[unknown, string]> = [
      [{ note: PHRASE }, FRAG],
      [{ note: PHRASE13 }, FRAG13],
      [{ note: PREFIX_PHRASE }, PREFIX_WORDS.slice(3, 6).join(' ')],
      [{ note: `trước ${PHRASE} sau` }, FRAG],
      [{ note: `trước ${PHRASE13} sau` }, FRAG13],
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
      [{ note: `${PHRASE} ${PHRASE13}` }, FRAG],
      [{ note: `zoom ${PHRASE}` }, FRAG],
      [{ note: `zoom ${PHRASE13}` }, FRAG13],
      // Mảng từ (đầy đủ + tiền tố) và container object/Map/
      // prototype.
      [{ note: WORDS }, WORDS[4]],
      [{ note: WORDS13 }, WORDS13[4]],
      [{ note: PREFIX_WORDS }, PREFIX_WORDS[4]],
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
    expect(strippedArray.note).toEqual(Array<null>(25).fill(null));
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
    const wordFields13 = Object.fromEntries(
      WORDS13.map((word, i) => [`word${i + 1}`, word]),
    );
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: PHRASE }) }, FRAG],
      // Khóa trùng: cụm trước, lành tính sau che bản parse.
      [
        { data: `{"note":${JSON.stringify(PHRASE)},"note":"lành tính"}` },
        FRAG,
      ],
      [
        { data: `{"note":${JSON.stringify(PHRASE13)},"note":"lành tính"}` },
        FRAG13,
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
      [{ meta: wordFields13 }, WORDS13[4]],
      [
        {
          note1: WORDS.slice(0, 13).join(' '),
          note2: WORDS.slice(13).join(' '),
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
    // Từ checksum thay bằng từ ngoài cụm: sai đặc tả và
    // không cửa sổ 13/25 nào khác hợp lệ (đã ép lúc sinh).
    const outsider25 = POOL.find((_, i) => !INDICES.includes(i))!;
    const outsider13 = POOL.find((_, i) => !INDICES13.includes(i))!;
    const broken25 = [...WORDS.slice(0, 24), outsider25];
    const broken13 = [...WORDS13.slice(0, 12), outsider13];
    expect(anyValidWindow([...INDICES.slice(0, 24),
      POOL.indexOf(outsider25)])).toBe(false);
    expect(anyValidWindow([...INDICES13.slice(0, 12),
      POOL.indexOf(outsider13)])).toBe(false);

    const benignCases: unknown[] = [
      // Nhắc tên định dạng không kèm cụm từ.
      { note: 'Monero legacy mnemonic gồm 25 từ, từ cuối là checksum' },
      { note: 'Polyseed gồm 16 từ, MyMonero dùng cụm 13 từ' },
      { note: 'hướng dẫn sao lưu ví bằng cụm từ khôi phục an toàn' },
      // Sai checksum / thiếu từ checksum / lặp một từ / dãy
      // đầu wordlist (từ checksum không nằm trong dữ liệu).
      { note: broken25.join(' ') },
      { note: broken13.join(' ') },
      { note: WORDS.slice(0, 24).join(' ') },
      { note: WORDS13.slice(0, 12).join(' ') },
      { note: Array<string>(25).fill('abbey').join(' ') },
      { note: Array<string>(13).fill('zoom').join(' ') },
      { note: POOL.slice(0, 25).join(' ') },
      { note: broken25 },
      { note: WORDS.slice(0, 24) },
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
      // Metadata Monero và khóa nghiệp vụ gần tên.
      {
        moneroEnabled: true,
        moneroWordCount: 25,
        mnemonicLength: 25,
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
    // ownKeys giấu từ cuối khi word1..word24 hiện: probe trực
    // tiếp tên mảnh còn thiếu bắt cụm tách field.
    const wordFields = Object.fromEntries(
      WORDS.map((word, i) => [`word${i + 1}`, word]),
    );
    const hiddenLastWord = hide(
      wordFields,
      WORDS.slice(0, 24).map((_, i) => `word${i + 1}`),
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
