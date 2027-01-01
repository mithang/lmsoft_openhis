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
 * mrqc vòng 61 S4 — secret tách field/mảng mảnh (residual
 * vòng 57/60): từng mảnh nằm dưới khóa lành tính (note1/note2,
 * word1..word12, parts:[...]) không khớp scanner nào, chỉ khi
 * ghép theo thứ tự mới thành bí mật nguyên vẹn (Stellar seed,
 * token vendor, khóa Fernet, mnemonic BIP39); và mảnh chia sẻ
 * mang tên share/shard/fragment/piece (Shamir/secret-sharing)
 * là vật liệu bí mật dù bản ghép không thuộc định dạng hãng
 * nào. Nay fail-closed mọi cửa (guard/strip/schema, JSON trùng
 * khóa/base64/một-nháy, YAML/query/XML, rot13/đảo ngược mảnh,
 * mảng/mảng object/Map/prototype/function, Proxy giấu mảnh)
 * theo hai chứng minh chặt: (1) bản ghép mảnh anh em/mảng
 * khớp detector bí mật trần nghiêm ngặt sẵn có (checksum/định
 * dạng), (2) >=2 mảnh share/shard/fragment/piece (hoặc part
 * kèm scheme shamir/secret-sharing) đều là vật liệu mã hóa
 * đủ dài/không placeholder. Địa chỉ/bodyPart part1/part2,
 * chunk1/chunk2 dữ liệu tệp, hash1/hash2 ghép thành hex 64
 * (mơ hồ hash/khóa hex — residual vòng 60 giữ nguyên), share
 * đơn/null/placeholder/ngắn, metadata shareCount, CCCD/GUID
 * tách field, GetAppToken Token JWT + MustChangePassword,
 * lưới người dùng limit=100, nhật ký lành tính và
 * []/0/null/false giữ nguyên. Fixture sinh tại chỗ/ghép mảnh,
 * không commit secret dạng thật. Residual: part/chunk/segment
 * vật liệu generic không kèm scheme/định dạng ghép được, mảnh
 * ở hai object anh em khác nhau, SLIP39/Electrum, hex 64 trần.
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

// Vật liệu tổng hợp xác định bằng LCG, không phải khóa thật.
function synthBytes(seed: number, length: number): number[] {
  let state = (seed * 2654435761) % 2147483648;
  return Array.from({ length }, () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return Math.floor(state / 65536) % 256;
  });
}

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function crc16Xmodem(bytes: readonly number[]): number {
  let crc = 0;
  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc;
}

function base32Encode(bytes: readonly number[]): string {
  let out = '';
  let acc = 0;
  let bits = 0;
  for (const byte of bytes) {
    acc = (acc << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      out += BASE32[(acc >> bits) & 31];
    }
  }
  if (bits > 0) out += BASE32[(acc << (5 - bits)) & 31];
  return out;
}

function synthStrKey(version: number, seed: number): string {
  const body = [version, ...synthBytes(seed, 32)];
  const crc = crc16Xmodem(body);
  return base32Encode([...body, crc & 0xff, (crc >> 8) & 0xff]);
}

const STELLAR = synthStrKey(0x90, 61);
const STELLAR_PUBLIC = synthStrKey(0x30, 61);
// Token vendor ghép mảnh lúc chạy, không commit dạng nguyên vẹn.
const VENDOR = ['ghp_', 'Ab3dF6hJ', 'kLmN8pQrStUvWxYz0123456789AB'].join('');
const FERNET = `${Buffer.from(synthBytes(97, 32)).toString('base64url')}=`;
// Mảnh chia sẻ generic (không thuộc định dạng hãng nào).
const SHARE1 = Buffer.from(synthBytes(131, 18)).toString('base64url');
const SHARE2 = Buffer.from(synthBytes(137, 18)).toString('base64url');
const CHUNK1 = Buffer.from(synthBytes(139, 24)).toString('base64');
const CHUNK2 = Buffer.from(synthBytes(149, 24)).toString('base64');

// Mnemonic tổng hợp từ pool đầu wordlist BIP39 + checksum.
const POOL =
  'abandon ability able about above absent absorb abstract absurd abuse access accident account accuse achieve acid acoustic acquire across act action actor actress actual adapt add addict address adjust admit adult advance advice aerobic affair afford afraid again age agent agree ahead aim air airport aisle alarm album alcohol alert alien all alley allow almost alone alpha already also alter always amateur amazing among amount amused analyst anchor ancient anger angle angry animal ankle announce annual another answer antenna antique anxiety any apart apology appear apple approve april arch arctic area arena argue arm armed armor army around arrange arrest arrive arrow art artefact artist artwork ask aspect assault asset assist assume asthma athlete atom attack attend attitude attract auction audit august aunt author auto autumn average avocado avoid awake aware away awesome awful awkward axis'.split(
    ' ',
  );

function synthPhrase(): string[] {
  const first = Array.from({ length: 11 }, (_, i) => (i * 37 + 7) % POOL.length);
  for (let last = 0; last < POOL.length; last += 1) {
    const indices = [...first, last];
    const bits = indices.map((index) => index.toString(2).padStart(11, '0')).join('');
    const entropy = Buffer.from(
      bits.slice(0, 128).match(/.{8}/g)!.map((byte) => parseInt(byte, 2)),
    );
    const checksum = createHash('sha256').update(entropy).digest()[0] >> 4;
    if (parseInt(bits.slice(128), 2) === checksum) {
      return indices.map((index) => POOL[index]);
    }
  }
  throw new Error('không sinh được cụm tổng hợp');
}

const WORDS = synthPhrase();
const rot13 = (s: string) =>
  s.replace(/[a-zA-Z]/g, (ch) =>
    String.fromCharCode(
      ((ch.charCodeAt(0) - (ch <= 'Z' ? 65 : 97) + 13) % 26) +
        (ch <= 'Z' ? 65 : 97),
    ),
  );

describe('mrqc r61 s4 — secret tách field/mảng mảnh', () => {
  it('fixture đúng hình: Stellar 56, vendor 40, Fernet 44, 12 từ', () => {
    expect(STELLAR).toMatch(/^S[A-D][A-Z2-7]{54}$/);
    expect(VENDOR).toHaveLength(40);
    expect(FERNET).toHaveLength(44);
    expect(FERNET.endsWith('=')).toBe(true);
    expect(WORDS).toHaveLength(12);
    expect(new Set(SHARE1).size).toBeGreaterThan(10);
  }, 60_000);

  it('mảnh ghép thành bí mật định dạng chặt bị chặn mọi dạng field', () => {
    const half = Math.floor(STELLAR.length / 2);
    const cases: Array<[unknown, string]> = [
      // Hai nửa Stellar dưới khóa lành tính đánh số.
      [{ note1: STELLAR.slice(0, half), note2: STELLAR.slice(half) }, STELLAR.slice(8, 24)],
      // Ba mảnh vendor, thứ tự khai báo đảo vẫn ghép theo chỉ số.
      [
        {
          data3: VENDOR.slice(26),
          data1: VENDOR.slice(0, 10),
          data2: VENDOR.slice(10, 26),
        },
        VENDOR.slice(10, 26),
      ],
      // Khóa Fernet tách part1/part2 (part generic nhưng ghép khớp).
      [{ part1: FERNET.slice(0, 22), part2: FERNET.slice(22) }, FERNET.slice(6, 22)],
      // Mnemonic tách word1..word12 và hai nửa cụm từ.
      [
        Object.fromEntries(WORDS.map((word, i) => [`word${i + 1}`, word])),
        WORDS[5],
      ],
      [
        {
          part1: WORDS.slice(0, 6).join(' '),
          part2: WORDS.slice(6).join(' '),
        },
        WORDS[8],
      ],
      // Mảng mảnh và mảng object {part, value}.
      [{ parts: [STELLAR.slice(0, half), STELLAR.slice(half)] }, STELLAR.slice(8, 24)],
      [{ items: ['lành tính', VENDOR.slice(0, 20), VENDOR.slice(20)] }, VENDOR.slice(4, 20)],
      [
        {
          entries: [
            { part: 1, value: STELLAR.slice(0, half) },
            { part: 2, value: STELLAR.slice(half) },
          ],
        },
        STELLAR.slice(8, 24),
      ],
      // Khóa chữ cái a/b và khóa số trần 0/1.
      [{ a: VENDOR.slice(0, 20), b: VENDOR.slice(20) }, VENDOR.slice(4, 20)],
      [
        { meta: { 0: STELLAR.slice(0, half), 1: STELLAR.slice(half) } },
        STELLAR.slice(8, 24),
      ],
      // Map/prototype/function.
      [
        { data: new Map<string, unknown>([['note1', STELLAR.slice(0, half)], ['note2', STELLAR.slice(half)]]) },
        STELLAR.slice(8, 24),
      ],
      [
        Object.assign(Object.create({ note2: STELLAR.slice(half) }), {
          note1: STELLAR.slice(0, half),
          px: 0,
        }),
        STELLAR.slice(8, 24),
      ],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
    const fn = Object.assign(() => null, {
      note1: STELLAR.slice(0, half),
      note2: STELLAR.slice(half),
    });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(
      STELLAR.slice(8, 24),
    );

    // Strip gỡ đúng mảnh, giữ anh em lành tính và []/0/null/false.
    expect(
      stripPayload({
        note1: STELLAR.slice(0, half),
        note2: STELLAR.slice(half),
        name: 'Hồ sơ A',
        empty: [],
        nothing: null,
        px: 0,
        flag: false,
      }),
    ).toEqual({
      name: 'Hồ sơ A',
      empty: [],
      nothing: null,
      px: 0,
      flag: false,
    });
    expect(
      QcItemSchema.safeParse({
        Id: 1,
        Name: 'A',
        data: { note1: STELLAR.slice(0, half), note2: STELLAR.slice(half) },
      }).success,
    ).toBe(false);
  }, 60_000);

  it('mảnh share/shard/fragment generic và part kèm scheme bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ share1: SHARE1, share2: SHARE2 }, SHARE1.slice(4, 18)],
      [{ shard_1: SHARE1, shard_2: SHARE2 }, SHARE1.slice(4, 18)],
      [{ fragment1: SHARE1, fragment2: SHARE2, fragment3: SHARE1 }, SHARE2.slice(4, 18)],
      [{ pieceA: SHARE1, pieceB: SHARE2 }, SHARE1.slice(4, 18)],
      [{ shares: [SHARE1, SHARE2] }, SHARE1.slice(4, 18)],
      [{ shards: [SHARE1, SHARE2], px: 0 }, SHARE2.slice(4, 18)],
      // part vật liệu generic chỉ chặn khi scheme khai secret-sharing.
      [
        { scheme: 'shamir', threshold: 2, part1: SHARE1, part2: SHARE2 },
        SHARE1.slice(4, 18),
      ],
      [
        { algorithm: 'secret-sharing', part1: SHARE1, part2: SHARE2 },
        SHARE2.slice(4, 18),
      ],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  }, 60_000);

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML/rot13 bị chặn', () => {
    const half = Math.floor(STELLAR.length / 2);
    const frag = STELLAR.slice(8, 24);
    const splitJson = JSON.stringify({
      note1: STELLAR.slice(0, half),
      note2: STELLAR.slice(half),
    });
    const cases: Array<[unknown, string]> = [
      [{ data: splitJson }, frag],
      // Khóa trùng: mảnh trước, lành tính sau che bản parse.
      [
        {
          data:
            `{"note1":${JSON.stringify(STELLAR.slice(0, half))},` +
            `"note2":${JSON.stringify(STELLAR.slice(half))},` +
            `"note1":"lành tính","note2":"lành tính"}`,
        },
        frag,
      ],
      [
        {
          data: `{'share1':'${SHARE1}','share2':'${SHARE2}','share1':'lành tính'}`,
        },
        SHARE2.slice(4, 18),
      ],
      [{ data: b64(splitJson) }, frag],
      [{ data: `note1: ${STELLAR.slice(0, half)}\nnote2: ${STELLAR.slice(half)}\npx: 0\n` }, frag],
      [{ data: `share1=${SHARE1}&share2=${SHARE2}&px=0` }, SHARE1.slice(4, 18)],
      [
        {
          data: `<share1>${SHARE1}</share1><share2>${SHARE2}</share2>`,
        },
        SHARE1.slice(4, 18),
      ],
      // Mảnh rot13/đảo ngược: bản ghép biến đổi ngược là bí mật.
      [
        {
          note1: rot13(STELLAR.slice(0, half)),
          note2: rot13(STELLAR.slice(half)),
        },
        rot13(frag),
      ],
      [
        {
          note1: [...STELLAR.slice(half)].reverse().join(''),
          note2: [...STELLAR.slice(0, half)].reverse().join(''),
        },
        [...frag].reverse().join(''),
      ],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  }, 60_000);

  it('part/chunk/hash/CCCD/share đơn-placeholder không chặn oan', () => {
    const guid = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6'].join('-');
    const hex64 = Buffer.from(synthBytes(151, 32)).toString('hex');
    const benignCases: unknown[] = [
      // Địa chỉ/cơ thể tách part: văn bản có dấu/khoảng trắng.
      { part1: 'Số 1, đường Lê Lợi', part2: 'Phường Bến Nghé, Quận 1' },
      { bodyPart1: 'Đầu', bodyPart2: 'Cổ', px: 0, flag: false },
      // Chunk dữ liệu tệp base64: generic, không scheme, ghép không khớp.
      { chunk1: CHUNK1, chunk2: CHUNK2 },
      { part1: SHARE1, part2: SHARE2 },
      // Hash tách đôi ghép hex 64: mơ hồ hash/khóa, giữ nguyên.
      { hash1: hex64.slice(0, 32), hash2: hex64.slice(32) },
      { note: hex64 },
      // Khóa công khai tách đôi ghép vẫn là khóa công khai.
      {
        note1: STELLAR_PUBLIC.slice(0, 28),
        note2: STELLAR_PUBLIC.slice(28),
      },
      // Share đơn/null/placeholder/ngắn và metadata.
      { share1: SHARE1 },
      { share1: SHARE1, share2: null },
      { share1: 'EXAMPLEEXAMPLEEXAMPLE1', share2: 'EXAMPLEEXAMPLEEXAMPLE2' },
      { share1: 'abc123', share2: 'def456' },
      { shareCount: 2, shareEnabled: true, shardLength: 24, px: 0 },
      { shares: ['phần một', 'phần hai'], empty: [], nothing: null },
      // Mnemonic thiếu từ/sai checksum tách field.
      Object.fromEntries(WORDS.slice(0, 11).map((word, i) => [`word${i + 1}`, word])),
      {
        part1: WORDS.slice(0, 6).join(' '),
        // Từ cuối khác hẳn cụm gốc và ngoài pool sinh cụm.
        // mrqc r64 s4: 'zoo' ở vị trí này tình cờ khớp tiền tố
        // Electrum segwit 100 nên nay là cụm hợp lệ thật, đổi
        // sang 'zebra' sai cả checksum BIP39 lẫn tiền tố.
        part2: [...WORDS.slice(6, 11), 'zebra'].join(' '),
      },
      // CCCD/GUID/limit tách field và ghi chú đánh số lành tính.
      { part1: '079201', part2: '001234', note: 'limit=100' },
      { id: guid, note1: 'Khám lần một', note2: 'Khám lần hai' },
      { note1: 'Đăng nhập thành công', note2: 'Đăng xuất', px: 0, flag: false },
    ];
    for (const payload of benignCases) expectBenign(payload);
  }, 60_000);

  it('Proxy giấu mảnh fail-closed; GetAppToken + limit=100 giữ nguyên', () => {
    const half = Math.floor(STELLAR.length / 2);
    const hide = (target: Record<string, unknown>, visible: string[]) =>
      new Proxy(target, {
        ownKeys: () => visible,
        getOwnPropertyDescriptor: (t, prop) =>
          typeof prop === 'string' && visible.includes(prop)
            ? { enumerable: true, configurable: true, value: t[prop] }
            : undefined,
      });
    const hidden = hide(
      { note1: STELLAR.slice(0, half), note2: STELLAR.slice(half), px: 0 },
      ['note1', 'px'],
    );
    expect(hasNonNullSecretField({ meta: hidden })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(
      STELLAR.slice(8, 24),
    );
    const hiddenShare = hide({ share1: SHARE1, share2: SHARE2, px: 0 }, [
      'share1',
      'px',
    ]);
    expect(hasNonNullSecretField({ meta: hiddenShare })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: hiddenShare }))).not.toContain(
      SHARE1.slice(4, 18),
    );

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
        meta: { share1: SHARE1, share2: SHARE2 },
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
          i === 99 ? { ...r, share1: SHARE1, share2: SHARE2 } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [
          {
            Id: 'l1',
            Description: `share1=${SHARE1}&share2=${SHARE2} dán nhầm vào nhật ký`,
          },
        ],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(SHARE1.slice(4, 18));
    expect(grid.rows[0]?.description).toContain('vào nhật ký');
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
          rows: [
            {
              Id: 'r1',
              Name: 'Vai trò',
              meta: { note1: STELLAR.slice(0, half), note2: STELLAR.slice(half) },
            },
          ],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 60_000);
});
