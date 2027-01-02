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
 * mrqc vòng 78 S4 — họ khóa riêng Move-chain trần chưa bao
 * phủ: Sui `suiprivkey1...` bech32 (byte cờ scheme
 * 0x00 Ed25519/0x01 secp256k1/0x02 secp256r1 + 32 byte khóa,
 * checksum polymod BIP-173 như họ bech32 vòng 46 nhưng hrp
 * này chưa có trong danh sách) và Aptos AIP-80
 * `ed25519-priv-0x<64 hex>`/`secp256k1-priv-...`/
 * `secp256r1-priv-...` nằm dưới khóa lành tính/giữa văn xuôi
 * từng lọt nguyên vẹn vì không kèm tên credential. Nay nhận
 * diện theo hrp/tiền tố scheme + đúng cấu trúc payload (Sui:
 * 33 byte, cờ <= 2, vật liệu thật; Aptos: đúng 64 hex, không
 * một byte lặp/placeholder), kể cả viết hoa, xuống dòng thụt
 * lề/nhóm khoảng trắng (Sui), rồi fail-closed mọi cửa
 * (guard/strip/schema, JSON trùng khóa/base64/một-nháy,
 * YAML/query/XML, Map, tách field mảnh). Địa chỉ công khai
 * 0x<64 hex>, khóa công khai `-pub-`, nhắc tên định dạng,
 * checksum sai, cờ scheme sai, sai độ dài, payload toàn 0/một
 * byte lặp, metadata, CCCD/GUID, GetAppToken Token JWT +
 * MustChangePassword, lưới người dùng limit=100, nhật ký lành
 * tính và []/0/null/false giữ nguyên. Fixture sinh tại chỗ:
 * hrp/tiền tố ghép mảnh ngắn, payload byte tổng hợp, checksum
 * tính tại chỗ, không commit khóa dạng thật. Residual: Sui
 * legacy base64 44 ký tự không đệm (mơ hồ hash base64 cùng
 * hình), Aptos multi-key/hex trần không tiền tố (mơ hồ hash),
 * passphrase tự do.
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
const hexOf = (bytes: number[]) =>
  bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('');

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

// Hrp/tiền tố ghép mảnh ngắn.
const HRP_SUI = ['sui', 'privkey'].join('');
const suiKey = (flag: number, seed: number) =>
  bech32(HRP_SUI, [flag, ...synth(32, seed)]);
const SUI_ED = suiKey(0, 11);
const SUI_K1 = suiKey(1, 23);
const SUI_R1 = suiKey(2, 37);
const SUI_UPPER = SUI_ED.toUpperCase();
const SUI_WRAPPED = `${SUI_K1.slice(0, 36)}\n  ${SUI_K1.slice(36)}`;
const SUI_GROUPED =
  SUI_R1.slice(0, 11) +
  (SUI_R1.slice(11).match(/.{1,8}/g) ?? []).join(' ');

const aptosKey = (scheme: string, seed: number, prefix = '0x') =>
  [scheme, '-priv-', prefix, hexOf(synth(32, seed))].join('');
const APTOS_ED = aptosKey('ed25519', 41);
const APTOS_K1 = aptosKey('secp256k1', 53);
const APTOS_R1 = aptosKey('secp256r1', 67, '');
const APTOS_UPPER_HEX =
  ['ed25519', '-priv-', '0x', hexOf(synth(32, 71)).toUpperCase()].join('');

// [tên, giá trị, mảnh đặc trưng để kiểm strip]
const KEYS: Array<[string, string, string]> = [
  ['sui-ed25519', SUI_ED, SUI_ED.slice(0, 44)],
  ['sui-secp256k1', SUI_K1, SUI_K1.slice(0, 44)],
  ['sui-secp256r1', SUI_R1, SUI_R1.slice(0, 44)],
  ['sui-upper', SUI_UPPER, SUI_UPPER.slice(0, 44)],
  ['sui-wrapped', SUI_WRAPPED, SUI_K1.slice(36, 60)],
  ['sui-grouped', SUI_GROUPED, SUI_R1.slice(11, 19)],
  ['aptos-ed25519', APTOS_ED, APTOS_ED.slice(0, 48)],
  ['aptos-secp256k1', APTOS_K1, APTOS_K1.slice(0, 52)],
  ['aptos-secp256r1-no0x', APTOS_R1, APTOS_R1.slice(0, 52)],
  ['aptos-upper-hex', APTOS_UPPER_HEX, APTOS_UPPER_HEX.slice(0, 48)],
];

describe('mrqc r78 s4 — khóa riêng Move-chain trần (Sui/Aptos)', () => {
  it('fixture đúng hình dạng từng họ', () => {
    expect(SUI_ED).toHaveLength(70);
    expect(SUI_ED.startsWith(HRP_SUI + '1')).toBe(true);
    expect(APTOS_ED).toHaveLength('ed25519-priv-0x'.length + 64);
    expect(APTOS_R1).toHaveLength('secp256r1-priv-'.length + 64);
  });

  it('mọi họ khóa trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, value, fragment] of KEYS) {
      expectBlocked({ note: `trước ${value} sau` }, fragment);
      expectBlocked({ meta: { item: { value } } }, fragment);
      void name;
    }
    expectBlocked({ items: ['lành tính', { note: SUI_ED }] },
      SUI_ED.slice(0, 44));
    expectBlocked(
      { data: new Map<string, unknown>([['note', APTOS_ED]]) },
      APTOS_ED.slice(0, 48),
    );

    // Strip chỉ thay đoạn khóa, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${SUI_ED} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước null sau limit=100',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      stripPayload({ note: `đầu\n${SUI_WRAPPED}\ncuối limit=100` }).note,
    ).toBe('đầu\nnull\ncuối limit=100');
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: APTOS_K1 },
      }).success,
    ).toBe(false);
  });

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML/tách mảnh bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: SUI_ED }) }, SUI_ED.slice(0, 44)],
      // Khóa trùng: khóa riêng trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(SUI_K1)},"note":"lành tính"}` },
        SUI_K1.slice(0, 44)],
      [{ data: `{"note":"${APTOS_ED}","note":"lành tính"}` },
        APTOS_ED.slice(0, 48)],
      [{ data: `{'note':'${APTOS_K1}','note':'lành tính'}` },
        APTOS_K1.slice(0, 52)],
      [{ data: b64(SUI_UPPER) }, SUI_UPPER.slice(0, 44)],
      [{ data: b64(JSON.stringify({ note: APTOS_R1 })) },
        APTOS_R1.slice(0, 52)],
      // YAML block scalar: thân khóa xuống dòng thụt lề hai khoảng trắng.
      [{ data: 'note: |\n  ' + SUI_WRAPPED.replace('\n', '\n  ') +
        '\npx: 0\n' },
        SUI_K1.slice(36, 60)],
      [{ data: `note=${encodeURIComponent(SUI_R1)}&px=0` },
        SUI_R1.slice(0, 44)],
      [{ data: `<note>${APTOS_ED}</note>` }, APTOS_ED.slice(0, 48)],
      // Tách field mảnh ghép lại thành khóa nguyên vẹn.
      [{ parts: [SUI_ED.slice(0, 35), SUI_ED.slice(35)] },
        SUI_ED.slice(35, 60)],
      [{ note1: APTOS_ED.slice(0, 40), note2: APTOS_ED.slice(40) },
        APTOS_ED.slice(40, 64)],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  });

  it('địa chỉ/khóa công khai/checksum sai/sai cấu trúc không chặn oan', () => {
    const flipLast = (value: string) =>
      value.slice(0, -1) + (value.endsWith('q') ? 'p' : 'q');
    const benignCases: unknown[] = [
      // Địa chỉ công khai Sui/Aptos 0x<64 hex> và khóa công khai.
      { note: '0x' + hexOf(synth(32, 83)) },
      { note: ['ed25519', '-pub-', '0x', hexOf(synth(32, 89))].join('') },
      { note: ['secp256k1', '-pub-', '0x', hexOf(synth(32, 97))].join('') },
      // Nhắc tên định dạng không kèm vật liệu.
      { note: `chính sách cấm lưu ${HRP_SUI}1 và ed25519-priv- trong hồ sơ limit=100` },
      // Checksum sai / cắt cụt / sai độ dài payload / cờ scheme sai.
      { note: flipLast(SUI_ED) },
      { note: SUI_ED.slice(0, 52) },
      { note: bech32(HRP_SUI, [0, ...synth(31, 101)]) },
      { note: bech32(HRP_SUI, [0, ...synth(33, 103)]) },
      { note: suiKey(3, 107) },
      { note: suiKey(255, 109) },
      // Payload toàn 0 / một byte lặp / placeholder q lặp.
      { note: bech32(HRP_SUI, [0, ...new Array(32).fill(0)]) },
      { note: bech32(HRP_SUI, [1, ...new Array(32).fill(0x11)]) },
      { note: HRP_SUI + '1' + 'q'.repeat(59) },
      // Aptos sai độ dài hex / placeholder một byte lặp / toàn 0.
      { note: aptosKey('ed25519', 113).slice(0, -2) },
      { note: aptosKey('ed25519', 127) + 'ab' },
      { note: ['ed25519', '-priv-', '0x', '11'.repeat(32)].join('') },
      { note: ['secp256k1', '-priv-', '0x', '00'.repeat(32)].join('') },
      { note: ['ed25519', '-priv-', '0x', 'zz'.repeat(32)].join('') },
      {
        keyType: 'bech32',
        suiKeyLength: 70,
        aptosEnabled: true,
        px: 0, flag: false, empty: [], nothing: null,
      },
      { cccd: '079201001234', note: 'limit=100' },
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

    const hidden = hide({ note: SUI_ED, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden })))
      .not.toContain(SUI_ED.slice(0, 44));
    expect(hasNonNullSecretField({ meta: { note: APTOS_ED } })).toBe(true);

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
        meta: { note: SUI_ED },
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
          i === 99 ? { ...r, note: APTOS_ED } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Khóa ${SUI_ED}` }],
        total: 1,
        page: 1,
        records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(SUI_ED.slice(0, 44));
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: APTOS_ED } }],
          total: 1,
          page: 1,
          records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
