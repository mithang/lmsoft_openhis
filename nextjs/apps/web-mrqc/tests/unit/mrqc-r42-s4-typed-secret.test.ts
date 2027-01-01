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
 * mrqc vòng 42 S4 — họ khóa riêng ví crypto định dạng cố định
 * trần: BIP32 extended private key xprv/yprv/zprv/tprv đúng
 * 111 ký tự base58, WIF và BIP38 bắt buộc base58check checksum
 * hợp lệ mới chặn (tránh chặn oan chuỗi base58 lành tính).
 * Extended public key xpub/ypub/zpub/tpub, placeholder/thân
 * lặp/cắt cụt/checksum sai, GetAppToken Token JWT, lưới người
 * dùng limit=100 và []/0/null/false giữ nguyên. Fixture sinh
 * tại chỗ từ mảng byte tổng hợp, ghép mảnh ngắn, không dùng
 * test-vector công khai hay secret dạng thật.
 */
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');

function expectBlocked(payload: unknown, secret: string) {
  expect(hasNonNullSecretField(payload), JSON.stringify(payload)).toBe(true);
  const out = stripPayload(payload);
  expect(JSON.stringify(out), JSON.stringify(payload)).not.toContain(secret);
  expect(hasNonNullSecretField(out)).toBe(false);
  return out;
}

function expectBenign(payload: unknown) {
  expect(hasNonNullSecretField(payload), JSON.stringify(payload)).toBe(false);
  expect(stripPayload(payload)).toEqual(payload);
}

// Bộ mã hóa base58check chỉ để dựng fixture tổng hợp trong test.
const ALPHABET =
  '123456789' + 'ABCDEFGH' + 'JKLMNPQR' + 'STUVWXYZ' +
  'abcdefgh' + 'ijkmnopq' + 'rstuvwxyz';

function base58Check(payload: number[]): string {
  const body = Buffer.from(payload);
  const first = createHash('sha256').update(body).digest();
  const second = createHash('sha256').update(first).digest();
  const full = Buffer.concat([body, second.subarray(0, 4)]);
  let zeros = 0;
  while (zeros < full.length && full[zeros] === 0) zeros += 1;
  let value = BigInt('0x' + full.toString('hex'));
  let encoded = '';
  while (value > 0n) {
    encoded = ALPHABET[Number(value % 58n)] + encoded;
    value /= 58n;
  }
  return '1'.repeat(zeros) + encoded;
}

// Byte tổng hợp xác định, không phải vật liệu khóa thật.
const synth = (length: number, seed: number) =>
  Array.from({ length }, (_, i) => (seed + i * 37 + i * i * 3) % 256);

// BIP32: version 4 byte + 74 byte thân + checksum 4 = 111 ký tự.
const extended = (version: number[], seed: number) =>
  base58Check([...version, ...synth(74, seed)]);
const XPRV = extended([0x04, 0x88, 0xad, 0xe4], 11);
const YPRV = extended([0x04, 0x9d, 0x78, 0x78], 23);
const ZPRV = extended([0x04, 0xb2, 0x43, 0x0c], 41);
const TPRV = extended([0x04, 0x35, 0x83, 0x94], 59);
const XPUB = extended([0x04, 0x88, 0xb2, 0x1e], 71);
const YPUB = extended([0x04, 0x9d, 0x7c, 0xb2], 83);
const ZPUB = extended([0x04, 0xb2, 0x47, 0x46], 97);
const TPUB = extended([0x04, 0x35, 0x87, 0xcf], 103);

// WIF: version + 32 byte (+ 0x01 nén) + checksum.
const WIF = base58Check([0x80, ...synth(32, 7)]);
const WIF_COMPRESSED = base58Check([0x80, ...synth(32, 13), 0x01]);
const WIF_TESTNET = base58Check([0xef, ...synth(32, 19)]);
const WIF_TESTNET_COMPRESSED = base58Check([0xef, ...synth(32, 29), 0x01]);

// BIP38: 0x0142/0x0143 + cờ + 36 byte + checksum = 58 ký tự 6P.
const BIP38 = base58Check([0x01, 0x42, 0xe0, ...synth(36, 31)]);
const BIP38_EC = base58Check([0x01, 0x43, 0x20, ...synth(36, 43)]);

// Đổi ký tự cuối sang ký tự base58 khác: checksum sai.
const corrupt = (value: string) =>
  value.slice(0, -1) + (value.endsWith('1') ? '2' : '1');

const KEYS: Array<[string, string]> = [
  ['xprv', XPRV],
  ['yprv', YPRV],
  ['zprv', ZPRV],
  ['tprv', TPRV],
  ['wif', WIF],
  ['wif-nén', WIF_COMPRESSED],
  ['wif-testnet', WIF_TESTNET],
  ['wif-testnet-nén', WIF_TESTNET_COMPRESSED],
  ['bip38', BIP38],
  ['bip38-ec', BIP38_EC],
];

describe('mrqc r42 s4 — khóa riêng ví crypto định dạng cố định trần', () => {
  it('fixture đúng hình dạng từng họ', () => {
    for (const [name, key] of KEYS.slice(0, 4)) {
      expect(key, name).toHaveLength(111);
      expect(key.startsWith(name)).toBe(true);
    }
    expect(WIF).toHaveLength(51);
    expect(WIF.startsWith('5')).toBe(true);
    expect(WIF_COMPRESSED).toHaveLength(52);
    expect('KL').toContain(WIF_COMPRESSED[0]);
    expect(WIF_TESTNET).toHaveLength(51);
    expect(WIF_TESTNET.startsWith('9')).toBe(true);
    expect(WIF_TESTNET_COMPRESSED).toHaveLength(52);
    expect(WIF_TESTNET_COMPRESSED.startsWith('c')).toBe(true);
    expect(BIP38).toHaveLength(58);
    expect(BIP38.startsWith('6P')).toBe(true);
    expect(BIP38_EC).toHaveLength(58);
    expect(BIP38_EC.startsWith('6P')).toBe(true);
    for (const pub of [XPUB, YPUB, ZPUB, TPUB]) {
      expect(pub).toHaveLength(111);
    }
    expect(XPUB.startsWith('xpub')).toBe(true);
  });

  it('mọi họ khóa riêng trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, key] of KEYS) {
      expectBlocked({ note: `khóa ${name}: ${key} hết` }, key);
      expectBlocked({ meta: { item: { value: key } } }, key);
    }
    expectBlocked({ items: ['lành tính', { note: XPRV }] }, XPRV);
    expectBlocked(
      { data: new Map<string, unknown>([['note', WIF_COMPRESSED]]) },
      WIF_COMPRESSED,
    );
    expectBlocked(
      Object.assign(Object.create({ note: BIP38 }), { px: 0 }),
      BIP38,
    );
    const fn = Object.assign(() => null, { note: ZPRV });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(ZPRV);

    // Strip chỉ thay đoạn khóa, giữ văn + []/0/null/false quanh.
    expect(
      stripPayload({
        note: `trước ${XPRV} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước null sau limit=100',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: WIF },
      }).success,
    ).toBe(false);
  });

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: XPRV }) }, XPRV],
      // Khóa trùng: khóa riêng trước, lành tính sau che bản parse.
      [{ data: `{"note":"${WIF}","note":"lành tính"}` }, WIF],
      [{ data: `{'note':'${BIP38}','note':'lành tính'}` }, BIP38],
      [{ data: b64(YPRV) }, YPRV],
      [{ data: b64(JSON.stringify({ note: WIF_COMPRESSED })) }, WIF_COMPRESSED],
      [{ data: `note: ${TPRV}\npx: 0\n` }, TPRV],
      [{ data: `note=${encodeURIComponent(BIP38_EC)}&px=0` }, BIP38_EC],
      [{ data: `<note>${ZPRV}</note>` }, ZPRV],
    ];
    for (const [payload, secret] of cases) expectBlocked(payload, secret);
  });

  it('xpub/placeholder/thân lặp/cắt cụt/checksum sai không chặn oan', () => {
    const benignCases: unknown[] = [
      // Extended public key là vật liệu công khai, giữ nguyên.
      { note: `xpub giám sát: ${XPUB}` },
      { note: YPUB, px: 0 },
      { note: ZPUB, flag: false },
      { note: TPUB, empty: [], nothing: null },
      // Nhắc tên định dạng không kèm vật liệu.
      { note: 'chính sách cấm lưu xprv, WIF và BIP38 trong hồ sơ' },
      { note: 'định dạng 6P là khóa BIP38 đã mã hóa' },
      // Placeholder/thân lặp một ký tự hoặc chu kỳ ngắn.
      { note: 'xprv' + 'x'.repeat(107) },
      { note: 'zprv' + 'aB3x'.repeat(27).slice(0, 107) },
      { note: 'tprv' + 'EXAMPLE'.repeat(16).slice(0, 107) },
      // Cắt cụt: thiếu độ dài cố định từng họ.
      { note: XPRV.slice(0, 110) },
      { note: XPRV.slice(0, 60) },
      { note: WIF.slice(0, 50) },
      { note: WIF_COMPRESSED.slice(0, 51) },
      { note: BIP38.slice(0, 57) },
      // Checksum sai: WIF/BIP38 không phải vật liệu dùng được.
      { note: corrupt(WIF) },
      { note: corrupt(WIF_COMPRESSED) },
      { note: corrupt(WIF_TESTNET) },
      { note: corrupt(BIP38) },
      { note: corrupt(BIP38_EC) },
      // Base58check hợp lệ nhưng version không phải WIF/BIP38
      // (vd địa chỉ/giá trị kiểm tra lành tính cùng độ dài).
      { note: base58Check([0x00, ...synth(32, 53)]) },
      { note: base58Check([0x01, 0x44, 0xe0, ...synth(36, 61)]) },
      {
        hashAlgorithm: 'SHA-256',
        hashLength: 32,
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

    const hidden = hide({ note: XPRV, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(XPRV);
    expect(hasNonNullSecretField({ meta: { note: WIF } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: BIP38 },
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
          i === 99 ? { ...r, note: XPRV } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Khóa ví ${WIF_COMPRESSED}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(WIF_COMPRESSED);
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: BIP38 } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
