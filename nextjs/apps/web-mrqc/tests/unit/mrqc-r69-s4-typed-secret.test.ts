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
 * mrqc vòng 69 S4 — mnemonic đánh số trần (residual lặp lại
 * từ vòng 57/63/64/65/66/67/68: "dạng đánh số 1. word
 * 2. word"): thẻ sao lưu giấy/ảnh chụp/OCR gần như luôn ghi
 * cụm khôi phục kèm số thứ tự từng từ (1. word 2. word…,
 * 1) word, #1 word, bảng hai cột 1/7/2/8…, ô bảng
 * | 1 | word |), nhưng chữ số + dấu chấm giữa hai từ làm
 * đứt dãy của mọi scanner mnemonic vòng 57-68 nên cụm hợp
 * lệ nằm dưới khóa lành tính/giữa văn xuôi từng lọt nguyên
 * vẹn. Nay fail-closed mọi cửa (guard/strip/schema, JSON
 * trùng khóa/base64/một-nháy, YAML/query/XML/văn xuôi, mảng
 * chuỗi đánh số/cặp [số, từ], tách field note1-note2,
 * Map/prototype/function, Proxy giấu note): trích các mục
 * đánh số kề nhau chỉ ngăn cách bằng khoảng trắng/dấu
 * phẩy/pipe/thẻ danh sách, sắp theo số thứ tự rồi kiểm
 * bằng đúng validator checksum/tiền tố của mọi họ mnemonic
 * đã đóng (BIP39/SLIP-0039/Electrum/Polyseed/Monero/
 * Algorand/TON) — số thứ tự chỉ là gợi ý thứ tự, checksum
 * mới là bằng chứng nên đánh số lệch/thiếu số mà từ vẫn
 * khớp checksum vẫn chặn. Sai checksum đồng thời sai tiền
 * tố Electrum, 11 mục, abandon lặp 12, danh sách bước
 * nghiệp vụ đánh số nhiều từ, nhắc tên định dạng, văn xuôi
 * Anh/Việt, metadata numberedList, CCCD/GUID, GetAppToken
 * Token JWT + MustChangePassword, lưới người dùng
 * limit=100, nhật ký lành tính và []/0/null/false giữ
 * nguyên. Fixture sinh tại chỗ từ pool 128 từ đầu wordlist
 * BIP39 công khai + checksum/tiền tố tính lúc chạy, cụm
 * BIP39 ép không khớp tiền tố Electrum và ngược lại để
 * chứng minh từng họ tự bắt, không commit cụm dạng thật.
 * Residual: cột mnemonic bảng cột–hàng mỗi từ một ô không
 * kèm số, object khóa số {"1": word}, danh sách HTML <ol>
 * không số trong văn bản, wordlist phi-Anh, cụm sai
 * checksum gõ nhầm một từ.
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

/** Checksum BIP39 (entropy BE + SHA-256) cho cụm 12 từ. */
function bip39Valid(indices: readonly number[]): boolean {
  const entropy = Buffer.alloc(16);
  let pos = 0;
  for (const index of indices) {
    for (let bit = 10; bit >= 0; bit -= 1) {
      if (pos < 128 && ((index >> bit) & 1) === 1) {
        entropy[pos >> 3] |= 1 << (7 - (pos & 7));
      }
      pos += 1;
    }
  }
  const expected = createHash('sha256').update(entropy).digest()[0] >> 4;
  return (indices[indices.length - 1] & 0x0f) === expected;
}

/** Tiền tố phiên bản Electrum của cụm. */
function electrumValid(words: readonly string[]): boolean {
  const digest = createHmac('sha512', 'Seed version')
    .update(words.join(' '))
    .digest();
  return (
    digest[0] === 0x01 || (digest[0] === 0x10 && digest[1] >> 4 <= 2)
  );
}

/**
 * Cụm tổng hợp 12 từ theo cấp số nhân modulo pool: họ yêu
 * cầu khớp, họ còn lại không khớp, bản thay từ cuối bằng từ
 * ngoài cụm sai cả hai họ.
 */
function synthPhrase(
  kind: 'bip39' | 'electrum',
): { indices: number[]; broken: number[] } {
  for (let step = 37; step < 128; step += 16) {
    for (let offset = 67; offset < 67 + 8192; offset += 1) {
      const indices = Array.from({ length: 12 }, (_, i) =>
        ((i + 1) * step + offset) % POOL.length,
      );
      if (new Set(indices).size <= 9) continue;
      const words = indices.map((index) => POOL[index]);
      if (kind === 'bip39' && !(bip39Valid(indices) && !electrumValid(words))) {
        continue;
      }
      if (
        kind === 'electrum' &&
        !(electrumValid(words) && !bip39Valid(indices))
      ) {
        continue;
      }
      const outsider = POOL.findIndex((_, i) => !indices.includes(i));
      if (outsider < 0) continue;
      const broken = [...indices.slice(0, 11), outsider];
      const brokenWords = broken.map((index) => POOL[index]);
      if (bip39Valid(broken) || electrumValid(brokenWords)) continue;
      return { indices, broken };
    }
  }
  throw new Error('không sinh được cụm tổng hợp');
}

const { indices: INDICES, broken: BROKEN } = synthPhrase('bip39');
const WORDS = INDICES.map((index) => POOL[index]);
const PHRASE = WORDS.join(' ');
const ELECTRUM_WORDS = synthPhrase('electrum').indices.map(
  (index) => POOL[index],
);

/** Đánh số từng từ theo mẫu cho trước (số bắt đầu từ 1). */
function numbered(
  words: readonly string[],
  format: (n: number, word: string) => string,
  joiner = ' ',
): string {
  return words.map((word, i) => format(i + 1, word)).join(joiner);
}

const DOT = numbered(WORDS, (n, w) => `${n}. ${w}`);
const FRAG = WORDS.slice(3, 6).join(' ');
const DOT_FRAG = numbered(WORDS.slice(3, 6), (n, w) => `${n + 3}. ${w}`);

describe('mrqc r69 s4 — mnemonic đánh số trần', () => {
  it('fixture đúng đặc tả từng họ, cụm trần đã bị chặn làm đối chứng', () => {
    expect(POOL).toHaveLength(128);
    expect(new Set(POOL).size).toBe(128);
    expect([...POOL].sort()).toEqual(POOL);
    expect(bip39Valid(INDICES)).toBe(true);
    expect(electrumValid(WORDS)).toBe(false);
    expect(electrumValid(ELECTRUM_WORDS)).toBe(true);
    // Đối chứng: cụm không đánh số đã đóng từ vòng 57.
    expectBlocked({ note: PHRASE }, FRAG);
  }, 60_000);

  it('mọi mẫu đánh số/bố cục cột/mảng bị chặn', () => {
    const twoColumn = [
      ...WORDS.slice(0, 6).flatMap((word, i) => [
        `${i + 1}. ${word}`,
        `${i + 7}. ${WORDS[i + 6]}`,
      ]),
    ].join(' ');
    const cases: Array<[unknown, string]> = [
      [{ note: DOT }, DOT_FRAG],
      [{ note: numbered(ELECTRUM_WORDS, (n, w) => `${n}. ${w}`) },
        ELECTRUM_WORDS[4]],
      [{ note: `trước ${DOT} sau` }, DOT_FRAG],
      [{ meta: { item: { value: DOT } } }, DOT_FRAG],
      [{ note: numbered(WORDS, (n, w) => `${n}) ${w}`, '\n') }, WORDS[4]],
      [{ note: numbered(WORDS, (n, w) => `#${n} ${w}`) }, WORDS[4]],
      [{ note: numbered(WORDS, (n, w) => `[${n}] ${w}`) }, WORDS[4]],
      [{ note: numbered(WORDS, (n, w) => `(${n}) ${w}`, ', ') }, WORDS[4]],
      [
        {
          note: numbered(
            WORDS,
            (n, w) => `${String(n).padStart(2, '0')}: ${w}`,
            '; ',
          ),
        },
        WORDS[4],
      ],
      [{ note: numbered(WORDS, (n, w) => `${n} - ${w}`, '\n') }, WORDS[4]],
      [{ note: numbered(WORDS, (n, w) => `${n}.${w}`) }, WORDS[4]],
      [
        {
          note:
            `| ${numbered(WORDS, (n, w) => `${n} | ${w}`, ' | ')} |`,
        },
        WORDS[4],
      ],
      [
        {
          note: WORDS.map((w, i) => `| ${i + 1} | ${w} |`).join('\n'),
        },
        WORDS[4],
      ],
      // Bố cục hai cột thẻ giấy: thứ tự văn bản 1,7,2,8…
      [{ note: twoColumn }, WORDS[4]],
      // Đánh số lệch (thiếu số 12, nhảy 13) mà từ vẫn khớp.
      [
        {
          note: WORDS.map((w, i) => `${i < 11 ? i + 1 : 13}. ${w}`).join(' '),
        },
        WORDS[4],
      ],
      [{ note: DOT.toUpperCase() }, WORDS[4].toUpperCase()],
      [
        {
          note:
            '<ol>' +
            WORDS.map((w, i) => `<li>${i + 1}. ${w}</li>`).join('') +
            '</ol>',
        },
        WORDS[4],
      ],
      // Mảng chuỗi đánh số / cặp [số, từ] / [số dạng chuỗi, từ].
      [{ note: WORDS.map((w, i) => `${i + 1}. ${w}`) }, WORDS[4]],
      [{ note: WORDS.map((w, i) => [i + 1, w]) }, WORDS[4]],
      [{ note: WORDS.map((w, i) => [String(i + 1), w]) }, WORDS[4]],
      [
        { items: ['lành tính', ...WORDS.map((w, i) => `${i + 1}. ${w}`), 0] },
        WORDS[11],
      ],
      [{ data: new Map<string, unknown>([['note', DOT]]) }, DOT_FRAG],
      [Object.assign(Object.create({ note: DOT }), { px: 0 }), DOT_FRAG],
    ];
    for (const [payload, fragment] of cases) {
      expectBlocked(payload, fragment);
    }
    const fn = Object.assign(() => null, { note: DOT });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(
      DOT_FRAG,
    );

    // Đảo ngược toàn văn bản đánh số vẫn bị chặn qua cách
    // đọc thay thế.
    const reversed = [...DOT].reverse().join('');
    expectBlocked({ note: reversed }, [...DOT_FRAG].reverse().join(''));

    // Strip thay toàn cụm đánh số, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${DOT} sau limit=100`,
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
    // Mảng đánh số: phần tử thuộc cụm null hóa, field anh
    // em ngoài mảng giữ nguyên.
    const strippedArray = stripPayload({
      note: WORDS.map((w, i) => `${i + 1}. ${w}`),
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
        data: { note: DOT },
      }).success,
    ).toBe(false);
  }, 60_000);

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML/tách field bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: DOT }) }, DOT_FRAG],
      // Khóa trùng: cụm đánh số trước, lành tính sau che bản parse.
      [
        { data: `{"note":${JSON.stringify(DOT)},"note":"lành tính"}` },
        DOT_FRAG,
      ],
      [{ data: `{'note':'${DOT}','note':'lành tính'}` }, DOT_FRAG],
      [{ data: b64(DOT) }, DOT_FRAG],
      [{ data: b64(JSON.stringify({ note: DOT })) }, DOT_FRAG],
      [
        {
          data:
            'note: |\n  ' +
            numbered(WORDS, (n, w) => `${n}. ${w}`, '\n  ') +
            '\npx: 0\n',
        },
        WORDS[4],
      ],
      [{ data: `note=${encodeURIComponent(DOT)}&px=0` }, DOT_FRAG],
      [{ data: `<note>${DOT}</note>` }, DOT_FRAG],
      [{ data: `dán nhầm thẻ: ${DOT} vào nhật ký` }, DOT_FRAG],
      // Tách field: hai nửa danh sách đánh số note1/note2.
      [
        {
          note1: numbered(WORDS.slice(0, 6), (n, w) => `${n}. ${w}`),
          note2: numbered(WORDS.slice(6), (n, w) => `${n + 6}. ${w}`),
        },
        WORDS[4],
      ],
    ];
    for (const [payload, fragment] of cases) {
      expectBlocked(payload, fragment);
    }
  }, 60_000);

  it('sai checksum/bước nghiệp vụ đánh số/văn xuôi không chặn oan', () => {
    const guid = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6'].join(
      '-',
    );
    const brokenWords = BROKEN.map((index) => POOL[index]);
    const benignCases: unknown[] = [
      // Nhắc tên định dạng không kèm cụm từ.
      { note: 'thẻ sao lưu ghi 1. word 2. word tới 12. word' },
      { note: 'hướng dẫn sao lưu ví bằng cụm từ khôi phục an toàn' },
      // Sai checksum + sai tiền tố / thiếu một mục / lặp một từ.
      { note: numbered(brokenWords, (n, w) => `${n}. ${w}`) },
      { note: numbered(WORDS.slice(0, 11), (n, w) => `${n}. ${w}`) },
      {
        note: numbered(
          Array<string>(12).fill('abandon'),
          (n, w) => `${n}. ${w}`,
        ),
      },
      { note: brokenWords.map((w, i) => `${i + 1}. ${w}`) },
      { note: WORDS.slice(0, 11).map((w, i) => [i + 1, w]) },
      // Danh sách bước nghiệp vụ đánh số, mỗi bước nhiều từ.
      {
        note:
          '1. Kiểm tra huyết áp và mạch\n2. Đo nhiệt độ cơ thể\n' +
          '3. Ghi vào hồ sơ bệnh án\n4. Bác sĩ ký xác nhận',
      },
      {
        note:
          '1. Check the patient identity band\n' +
          '2. Verify the medication order\n' +
          '3. Record the dose in the chart',
      },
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
      // Metadata danh sách đánh số và khóa nghiệp vụ gần tên.
      {
        numberedList: true,
        wordCount: 12,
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
    const hidden = hide({ note: DOT, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(
      DOT_FRAG,
    );
    expect(hasNonNullSecretField({ meta: { note: DOT } })).toBe(true);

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
        meta: { note: DOT },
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
        rows: rows.map((r, i) => (i === 99 ? { ...r, note: DOT } : r)),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [
          {
            Id: 'l1',
            Description: `thẻ: ${DOT} dán nhầm vào nhật ký`,
          },
        ],
        total: 1,
        page: 1,
        records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(DOT_FRAG);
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
              meta: { note: DOT },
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
