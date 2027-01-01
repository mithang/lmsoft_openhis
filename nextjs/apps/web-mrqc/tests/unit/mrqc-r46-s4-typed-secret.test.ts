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
 * mrqc vòng 46 S4 — họ khóa riêng bech32 trần (residual vòng
 * 45 "WireGuard/nsec trần"): Nostr nsec (32 byte) và ncryptsec
 * NIP-49 (91 byte: version 0x02 + log_n + salt 16 + nonce 24 +
 * security byte + ciphertext 48), age hậu lượng tử
 * AGE-SECRET-KEY-PQ-1 (seed 32 byte; bản X25519
 * AGE-SECRET-KEY-1 đã đóng vòng 37, bản PQ từng lọt vì "-PQ-"
 * chen giữa), và khóa ký Cardano CIP-5 hrp *_sk (32/64 byte)/
 * *_xsk (64/96/128 byte) nằm dưới khóa lành tính/giữa văn xuôi
 * từng lọt nguyên vẹn vì không kèm tên credential. Nay nhận
 * diện theo hrp bí mật + checksum bech32 (polymod BIP-173) +
 * đúng độ dài/cấu trúc payload từng họ, kể cả viết hoa/toàn
 * thường/lẫn hoa thường, xuống dòng thụt lề và nhóm khoảng
 * trắng kiểu hiển thị, rồi fail-closed mọi cửa (guard/strip/
 * schema, JSON trùng khóa/base64/một-nháy, YAML block/query/
 * XML, Map/prototype/function, Proxy giấu note). Khóa công
 * khai cùng hệ (npub/note/addr/stake/addr_vk/addr_xvk/age1),
 * nhắc tên hrp, checksum sai, sai độ dài payload, payload toàn
 * 0/một byte lặp, ncryptsec sai version/log_n/security byte,
 * metadata, GetAppToken Token JWT, lưới người dùng limit=100,
 * nhật ký lành tính và []/0/null/false giữ nguyên. Fixture
 * sinh tại chỗ: hrp ghép mảnh ngắn, payload byte tổng hợp,
 * checksum tính tại chỗ, không dùng khóa dạng thật. Residual:
 * mnemonic BIP39 trần, khóa hex trần mơ hồ (ETH/Monero),
 * WireGuard trần (mơ hồ khóa công khai cùng định dạng), KDB
 * 1.x, BKS/UBER, Bitwarden type 0/3/4, Salted thân
 * stream-cipher không bội 16, os_crypt plaintext dưới 8 byte
 * và bech32 checksum sai/cắt cụt là họ khác, chưa đóng.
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

// Byte tổng hợp xác định, không phải vật liệu khóa thật.
const synth = (length: number, seed: number) =>
  Array.from({ length }, (_, i) => (seed + i * 37 + i * i * 3) % 256);

// --- Bộ mã hóa bech32 (BIP-173) chỉ để sinh fixture -------------
const CHARSET = ['qpzry9x8', 'gf2tvdw0', 's3jn54kh', 'ce6mua7l'].join('');
const polymod = (values: number[]) => {
  const gen = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
  let chk = 1;
  for (const value of values) {
    const top = chk >> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ value;
    for (let i = 0; i < 5; i += 1) {
      if ((top >> i) & 1) chk ^= gen[i];
    }
  }
  return chk;
};
const hrpExpand = (hrp: string) => [
  ...[...hrp].map((ch) => ch.charCodeAt(0) >> 5),
  0,
  ...[...hrp].map((ch) => ch.charCodeAt(0) & 31),
];
const toWords = (bytes: number[]) => {
  let acc = 0;
  let bits = 0;
  const words: number[] = [];
  for (const byte of bytes) {
    acc = (acc << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      words.push((acc >> bits) & 31);
    }
  }
  if (bits > 0) words.push((acc << (5 - bits)) & 31);
  return words;
};
const bech32 = (hrp: string, bytes: number[]) => {
  const words = toWords(bytes);
  const checksum = polymod([...hrpExpand(hrp), ...words, 0, 0, 0, 0, 0, 0]) ^ 1;
  const tail = Array.from(
    { length: 6 },
    (_, i) => (checksum >> (5 * (5 - i))) & 31,
  );
  return (
    hrp + '1' +
    [...words, ...tail].map((word) => CHARSET[word]).join('')
  );
};

// Hrp ghép mảnh ngắn (≤11 ký tự mỗi mảnh).
const HRP_NSEC = ['ns', 'ec'].join('');
const HRP_NCRYPTSEC = ['ncrypt', 'sec'].join('');
const HRP_AGE_PQ = ['age-secret', '-key-pq-'].join('');
const HRP_AGE_PQ_UPPER = ['AGE-SECRET', '-KEY-PQ-'].join('');

const NSEC = bech32(HRP_NSEC, synth(32, 11));
const NSEC_UPPER = NSEC.toUpperCase();
// Lẫn hoa/thường: checksum vẫn khớp khi hạ thường toàn bộ.
const NSEC_MIXED = NSEC
  .split('')
  .map((ch, i) => (i % 3 === 0 ? ch.toUpperCase() : ch))
  .join('');
// NIP-49: version 0x02 + log_n 16 + salt 16 + nonce 24 +
// security byte 1 + ciphertext 48 = 91 byte.
const ncryptsecBytes = (version: number, logN: number, security: number) => [
  version, logN, ...synth(16, 13), ...synth(24, 17), security,
  ...synth(48, 19),
];
const NCRYPTSEC = bech32(HRP_NCRYPTSEC, ncryptsecBytes(2, 16, 1));
const AGE_PQ = bech32(HRP_AGE_PQ, synth(32, 23)).toUpperCase();
const AGE_PQ_LOWER = bech32(HRP_AGE_PQ, synth(32, 29));
const ADDR_XSK = bech32(['addr', '_xsk'].join(''), synth(96, 31));
const ROOT_XSK = bech32(['root', '_xsk'].join(''), synth(128, 37));
const ACCT_XSK = bech32(['acct', '_xsk'].join(''), synth(64, 41));
const STAKE_SK = bech32(['stake', '_sk'].join(''), synth(32, 43));
const ED_SK = bech32(['ed25519', '_sk'].join(''), synth(32, 47));
const ED_E_SK = bech32(['ed25519e', '_sk'].join(''), synth(64, 53));
const VRF_SK = bech32(['vrf', '_sk'].join(''), synth(32, 59));

// Xuống dòng thụt lề và nhóm khoảng trắng kiểu hiển thị.
const NSEC_WRAPPED = `${NSEC.slice(0, 32)}\n  ${NSEC.slice(32)}`;
const AGE_PQ_GROUPED =
  AGE_PQ.slice(0, 19) +
  (AGE_PQ.slice(19).match(/.{1,8}/g) ?? []).join(' ');

// [tên, giá trị, mảnh đặc trưng để kiểm strip]
const KEYS: Array<[string, string, string]> = [
  ['nsec', NSEC, NSEC.slice(0, 40)],
  ['nsec-upper', NSEC_UPPER, NSEC_UPPER.slice(0, 40)],
  ['nsec-mixed', NSEC_MIXED, NSEC_MIXED.slice(0, 40)],
  ['ncryptsec', NCRYPTSEC, NCRYPTSEC.slice(0, 48)],
  ['age-pq', AGE_PQ, AGE_PQ.slice(0, 48)],
  ['age-pq-lower', AGE_PQ_LOWER, AGE_PQ_LOWER.slice(0, 48)],
  ['addr-xsk', ADDR_XSK, ADDR_XSK.slice(0, 48)],
  ['root-xsk', ROOT_XSK, ROOT_XSK.slice(0, 48)],
  ['acct-xsk', ACCT_XSK, ACCT_XSK.slice(0, 48)],
  ['stake-sk', STAKE_SK, STAKE_SK.slice(0, 40)],
  ['ed25519-sk', ED_SK, ED_SK.slice(0, 40)],
  ['ed25519e-sk', ED_E_SK, ED_E_SK.slice(0, 48)],
  ['vrf-sk', VRF_SK, VRF_SK.slice(0, 40)],
  ['nsec-wrapped', NSEC_WRAPPED, NSEC.slice(32, 56)],
  ['age-pq-grouped', AGE_PQ_GROUPED, AGE_PQ.slice(19, 27)],
];

describe('mrqc r46 s4 — khóa riêng bech32 trần', () => {
  it('fixture đúng hình dạng từng họ', () => {
    expect(NSEC).toHaveLength(63);
    expect(NSEC.startsWith(HRP_NSEC + '1')).toBe(true);
    expect(NCRYPTSEC).toHaveLength(162);
    expect(NCRYPTSEC.startsWith(HRP_NCRYPTSEC + '1')).toBe(true);
    expect(AGE_PQ).toHaveLength(77);
    expect(AGE_PQ.startsWith(HRP_AGE_PQ_UPPER + '1')).toBe(true);
    expect(ADDR_XSK.startsWith(['addr', '_xsk1'].join(''))).toBe(true);
    expect(STAKE_SK).toHaveLength(8 + 1 + 58);
  });

  it('mọi họ khóa trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, value, fragment] of KEYS) {
      expectBlocked({ note: `trước ${value} sau` }, fragment);
      expectBlocked({ meta: { item: { value } } }, fragment);
      void name;
    }
    expectBlocked({ items: ['lành tính', { note: NSEC }] },
      NSEC.slice(0, 40));
    expectBlocked(
      { data: new Map<string, unknown>([['note', AGE_PQ]]) },
      AGE_PQ.slice(0, 48),
    );
    expectBlocked(
      Object.assign(Object.create({ note: NCRYPTSEC }), { px: 0 }),
      NCRYPTSEC.slice(0, 48),
    );
    const fn = Object.assign(() => null, { note: ADDR_XSK });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn })))
      .not.toContain(ADDR_XSK.slice(0, 48));

    // Strip chỉ thay đoạn khóa, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${NSEC} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước null sau limit=100',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      stripPayload({ note: `đầu\n${NSEC_WRAPPED}\ncuối limit=100` }).note,
    ).toBe('đầu\nnull\ncuối limit=100');
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: AGE_PQ },
      }).success,
    ).toBe(false);
  });

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: NSEC }) }, NSEC.slice(0, 40)],
      // Khóa trùng: khóa riêng trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(AGE_PQ)},"note":"lành tính"}` },
        AGE_PQ.slice(0, 48)],
      [{ data: `{"note":"${NCRYPTSEC}","note":"lành tính"}` },
        NCRYPTSEC.slice(0, 48)],
      [{ data: `{'note':'${ADDR_XSK}','note':'lành tính'}` },
        ADDR_XSK.slice(0, 48)],
      [{ data: b64(NSEC_UPPER) }, NSEC_UPPER.slice(0, 40)],
      [{ data: b64(JSON.stringify({ note: STAKE_SK })) },
        STAKE_SK.slice(0, 40)],
      // YAML block scalar: thân khóa xuống dòng thụt lề hai khoảng trắng.
      [{ data: 'note: |\n  ' + NSEC_WRAPPED.replace('\n', '\n  ') +
        '\npx: 0\n' },
        NSEC.slice(32, 56)],
      [{ data: `note=${encodeURIComponent(AGE_PQ)}&px=0` },
        AGE_PQ.slice(0, 48)],
      [{ data: `<note>${ED_SK}</note>` }, ED_SK.slice(0, 40)],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  });

  it('khóa công khai/checksum sai/sai cấu trúc không chặn oan', () => {
    const flipLast = (value: string) =>
      value.slice(0, -1) + (value.endsWith('q') ? 'p' : 'q');
    const benignCases: unknown[] = [
      // Khóa công khai/địa chỉ cùng hệ bech32.
      { note: bech32(['np', 'ub'].join(''), synth(32, 61)) },
      { note: bech32(['no', 'te'].join(''), synth(32, 67)) },
      { note: bech32('addr', synth(57, 71)) },
      { note: bech32('stake', synth(29, 73)) },
      { note: bech32(['addr', '_vk'].join(''), synth(32, 79)) },
      { note: bech32(['addr', '_xvk'].join(''), synth(96, 83)) },
      { note: bech32('age', synth(32, 89)) },
      // Nhắc tên hrp không kèm vật liệu.
      { note: `chính sách cấm lưu ${HRP_NSEC}1 và ${HRP_NCRYPTSEC}1 trong hồ sơ limit=100` },
      { note: `định dạng ${HRP_AGE_PQ_UPPER}1 là khóa hậu lượng tử` },
      // Checksum sai / cắt cụt / sai độ dài payload.
      { note: flipLast(NSEC) },
      { note: flipLast(AGE_PQ) },
      { note: flipLast(ADDR_XSK) },
      { note: NSEC.slice(0, 48) },
      { note: bech32(HRP_NSEC, synth(31, 97)) },
      { note: bech32(HRP_NSEC, synth(33, 101)) },
      { note: bech32(HRP_AGE_PQ, synth(31, 103)) },
      { note: bech32(['addr', '_xsk'].join(''), synth(32, 107)) },
      { note: bech32(['addr', '_sk'].join(''), synth(96, 109)) },
      // Payload toàn 0 / một byte lặp / placeholder q lặp.
      { note: bech32(HRP_NSEC, new Array(32).fill(0)) },
      { note: bech32(HRP_NSEC, new Array(32).fill(0x11)) },
      { note: HRP_NSEC + '1' + 'q'.repeat(58) },
      // ncryptsec sai version/log_n/security byte/độ dài.
      { note: bech32(HRP_NCRYPTSEC, ncryptsecBytes(3, 16, 1)) },
      { note: bech32(HRP_NCRYPTSEC, ncryptsecBytes(2, 23, 1)) },
      { note: bech32(HRP_NCRYPTSEC, ncryptsecBytes(2, 0, 1)) },
      { note: bech32(HRP_NCRYPTSEC, ncryptsecBytes(2, 16, 3)) },
      { note: bech32(HRP_NCRYPTSEC, ncryptsecBytes(2, 16, 1).slice(0, 90)) },
      {
        keyType: 'bech32',
        nsecLength: 63,
        px: 0, flag: false, empty: [], nothing: null,
      },
      { data: '2027-01-01T08:00:00 INFO GetAppToken thành công px=0 limit=100' },
      {
        id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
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

    const hidden = hide({ note: NSEC, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden })))
      .not.toContain(NSEC.slice(0, 40));
    expect(hasNonNullSecretField({ meta: { note: AGE_PQ } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: NSEC },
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
          i === 99 ? { ...r, note: AGE_PQ } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Khóa ${NSEC}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(NSEC.slice(0, 40));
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: AGE_PQ } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
