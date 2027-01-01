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
 * mrqc vòng 51 S4 — residual vòng 40: verifier mật khẩu định
 * dạng cố định còn sót dưới khóa lành tính/giữa văn xuôi từng
 * lọt nguyên vẹn vì không kèm tên credential: SCRAM
 * PostgreSQL/MongoDB (SCRAM-SHA-256$iter:salt$StoredKey:
 * ServerKey), hash SQL Server sys.sql_logins (0x0100 SHA-1 /
 * 0x0200 SHA-512, cả dạng hex trần và base64 varbinary) và
 * ASP.NET Identity (v2 0x00+salt+subkey, v3 header
 * prf/iter/saltlen + salt + subkey, base64) — residual đã ghi
 * ở vòng 40. Nay fail-closed mọi cửa (guard/strip/schema,
 * JSON trùng khóa/base64/một-nháy, YAML block/query/XML,
 * Map/prototype/function, Proxy giấu note) theo cấu trúc chặt
 * từng họ (đúng độ dài salt/khóa theo thuật toán, header/
 * phiên bản, độ phân biệt byte). Cùng họ SCRAM: tên
 * storedKey/serverKey dạng khóa object/cặp văn bản. Nhắc tên
 * thuật toán, bản cắt cụt/sai độ dài khóa, phiên bản lạ,
 * placeholder EXAMPLE/x lặp/toàn 0, metadata
 * hashAlgorithm/scramEnabled/storedKeyLength, GUID/CCCD,
 * GetAppToken Token JWT, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên. Fixture ghép mảnh
 * nhãn + byte tổng hợp xác định tính tại chỗ, không commit
 * verifier/secret dạng thật. Residual: hash hex trần không
 * tiền tố (NTLM/SHA-256), thành phần SCRAM dưới tên generic,
 * verifier nhị phân dạng mảng byte.
 */
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');
const b64Bytes = (bytes: number[]) => Buffer.from(bytes).toString('base64');
const hexBytes = (bytes: number[]) => Buffer.from(bytes).toString('hex');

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

// Byte tổng hợp xác định, không phải vật liệu tài khoản thật.
const synth = (seed: number, length: number) =>
  Array.from({ length }, (_, i) => (i * 37 + seed) % 256);
const u32be = (n: number) => [
  (n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255,
];

// SCRAM: nhãn ghép mảnh, salt 16 byte, StoredKey/ServerKey
// đúng độ dài đầu ra của thuật toán.
const scramLabel = ['SCR', 'AM'].join('');
function scramVerifier(
  algo: string,
  keyLength: number,
  iterations = 4096,
  seed = 11,
): string {
  return (
    `${scramLabel}-${algo}$${iterations}:` +
    `${b64Bytes(synth(seed, 16))}$` +
    `${b64Bytes(synth(seed + 12, keyLength))}:` +
    `${b64Bytes(synth(seed + 48, keyLength))}`
  );
}
const SCRAM256 = scramVerifier('SHA-256', 32);
const SCRAM1 = scramVerifier('SHA-1', 20, 10000, 23);
const SCRAM512 = scramVerifier('SHA-512', 64, 15000, 41);
const SCRAM_FRAGMENT = SCRAM256.slice(24, 48);

// SQL Server password_hash: header phiên bản + salt 4 byte +
// SHA-1 20 byte (0x0100) / SHA-512 64 byte (0x0200).
const mssqlBytes = (version: number, hashLength: number, seed: number) => [
  version, 0, ...synth(seed, 4), ...synth(seed + 6, hashLength),
];
const MSSQL1_BYTES = mssqlBytes(1, 20, 7);
const MSSQL2_BYTES = mssqlBytes(2, 64, 19);
const MSSQL1 = `0x${hexBytes(MSSQL1_BYTES).toUpperCase()}`;
const MSSQL2 = `0x${hexBytes(MSSQL2_BYTES)}`;
const MSSQL_FRAGMENT = MSSQL2.slice(16, 48);

// ASP.NET Identity: v2 = 0x00 + salt 16 + subkey 32; v3 =
// 0x01 + prf/iter/saltlen BE + salt + subkey.
const ASP_V2 = b64Bytes([0, ...synth(17, 16), ...synth(29, 32)]);
const aspV3 = (prf: number, iterations: number, subkeyLength: number) =>
  b64Bytes([
    1, ...u32be(prf), ...u32be(iterations), ...u32be(16),
    ...synth(17, 16), ...synth(29, subkeyLength),
  ]);
const ASP_V3 = aspV3(1, 100000, 32);
const ASP_V3_SHA512 = aspV3(2, 100000, 64);
const ASP_FRAGMENT = ASP_V3.slice(20, 44);

// [tên, giá trị chuỗi, mảnh đặc trưng để kiểm strip]
const VERIFIERS: Array<[string, string, string]> = [
  ['scram-sha256', SCRAM256, SCRAM_FRAGMENT],
  ['scram-sha1', SCRAM1, SCRAM1.slice(22, 42)],
  ['scram-sha512', SCRAM512, SCRAM512.slice(25, 49)],
  ['scram-lower-label',
    `${scramLabel.toLowerCase()}-sha-256${SCRAM256.slice(13)}`,
    SCRAM_FRAGMENT],
  ['scram-plus', scramVerifier('SHA-256-PLUS', 32, 4096, 53),
    scramVerifier('SHA-256-PLUS', 32, 4096, 53).slice(29, 53)],
  ['mssql-0100-upper', MSSQL1, MSSQL1.slice(14, 38)],
  ['mssql-0200-lower', MSSQL2, MSSQL_FRAGMENT],
  ['mssql-bare-hex', MSSQL2.slice(2), MSSQL_FRAGMENT],
  ['mssql-0X', `0X${hexBytes(MSSQL1_BYTES)}`, MSSQL1.slice(14, 38).toLowerCase()],
  ['mssql-base64-v1', b64Bytes(MSSQL1_BYTES), b64Bytes(MSSQL1_BYTES).slice(10, 30)],
  ['mssql-base64-v2', b64Bytes(MSSQL2_BYTES), b64Bytes(MSSQL2_BYTES).slice(10, 34)],
  ['aspnet-v2', ASP_V2, ASP_V2.slice(16, 40)],
  ['aspnet-v3', ASP_V3, ASP_FRAGMENT],
  ['aspnet-v3-sha512', ASP_V3_SHA512, ASP_V3_SHA512.slice(20, 44)],
  ['aspnet-v3-legacy-iter', aspV3(0, 1000, 32), aspV3(0, 1000, 32).slice(20, 44)],
  // Cắt cụt dài vẫn chứa salt + StoredKey/subkey đủ vật liệu.
  ['scram-no-serverkey',
    SCRAM256.slice(0, SCRAM256.lastIndexOf(':')), SCRAM_FRAGMENT],
  ['aspnet-v3-truncated-long', ASP_V3.slice(0, 60), ASP_FRAGMENT],
];

describe('mrqc r51 s4 — verifier mật khẩu SCRAM/SQL Server/ASP.NET trần', () => {
  it('fixture đúng cấu trúc từng họ verifier', () => {
    expect(SCRAM256).toContain('$4096:');
    expect(Buffer.from(SCRAM256.split('$')[2].split(':')[0], 'base64'))
      .toHaveLength(32);
    expect(MSSQL1).toHaveLength(54);
    expect(MSSQL2).toHaveLength(142);
    expect(Buffer.from(ASP_V2, 'base64')).toHaveLength(49);
    expect(Buffer.from(ASP_V3, 'base64')[0]).toBe(1);
    expect(new Set(SCRAM256).size).toBeGreaterThanOrEqual(10);
  });

  it('mọi dạng verifier trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, value, fragment] of VERIFIERS) {
      expectBlocked({ note: `trước ${value} sau` }, fragment);
      expectBlocked({ meta: { item: { value } } }, fragment);
      void name;
    }
    expectBlocked(
      { items: ['lành tính', { note: `dump: ${SCRAM256}` }] },
      SCRAM_FRAGMENT,
    );
    expectBlocked(
      { data: new Map<string, unknown>([['note', MSSQL2]]) },
      MSSQL_FRAGMENT,
    );
    expectBlocked(
      Object.assign(Object.create({ note: ASP_V3 }), { px: 0 }),
      ASP_FRAGMENT,
    );
    const fn = Object.assign(() => null, { note: SCRAM256 });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn })))
      .not.toContain(SCRAM_FRAGMENT);

    // Strip chỉ thay verifier, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${SCRAM256} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước null sau limit=100',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: MSSQL2 },
      }).success,
    ).toBe(false);
  });

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: SCRAM256 }) }, SCRAM_FRAGMENT],
      // Khóa trùng: verifier trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(SCRAM256)},"note":"lành tính"}` },
        SCRAM_FRAGMENT],
      [{ data: `{"note":${JSON.stringify(MSSQL2)},"note":"lành tính"}` },
        MSSQL_FRAGMENT],
      [{ data: `{'note':'${ASP_V3}','note':'lành tính'}` }, ASP_FRAGMENT],
      [{ data: b64(SCRAM256) }, SCRAM_FRAGMENT],
      [{ data: b64(JSON.stringify({ note: MSSQL2 })) }, MSSQL_FRAGMENT],
      // YAML block scalar: thân verifier xuống dòng thụt lề.
      [{ data: `note: |\n  ${SCRAM256}\npx: 0\n` }, SCRAM_FRAGMENT],
      [{ data: `note=${encodeURIComponent(MSSQL2)}&px=0` }, MSSQL_FRAGMENT],
      [{ data: `<note>${ASP_V3}</note>` }, ASP_FRAGMENT],
      [{ data: `<a href="?v=${encodeURIComponent(SCRAM256)}">xem</a>` },
        SCRAM_FRAGMENT],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  });

  it('storedKey/serverKey khóa object và cặp văn bản bị chặn', () => {
    const stored = b64Bytes(synth(23, 32));
    const server = b64Bytes(synth(59, 32));
    expectBlocked({ storedKey: stored }, stored.slice(4, 24));
    expectBlocked({ meta: { serverKey: server } }, server.slice(4, 24));
    expectBlocked(
      { note: `storedKey=${stored}` },
      stored.slice(4, 24),
    );
    // Metadata độ dài và credential null giữ nguyên như mọi vòng.
    expectBenign({ storedKeyLength: 32, serverKeyLength: 32, px: 0 });
    expect(
      hasNonNullSecretField({ storedKey: null, serverKey: null }),
    ).toBe(false);
    expect(
      stripPayload({ storedKey: null, serverKey: null, px: 0, flag: false }),
    ).toEqual({ px: 0, flag: false });
  });

  it('nhắc thuật toán/cắt cụt/sai cấu trúc/placeholder/CCCD không chặn oan', () => {
    const keyId = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6']
      .join('-');
    const zeroSalt = b64Bytes(new Array(16).fill(0));
    const zeroKey = b64Bytes(new Array(32).fill(0));
    const benignCases: unknown[] = [
      { note: `${scramLabel}-SHA-256 là cơ chế xác thực của PostgreSQL` },
      { note: `${scramLabel}-SHA-256$4096: là tiền tố verifier` },
      // Cắt cụt ngắn/khóa ngắn hơn đầu ra thuật toán.
      { note: scramVerifier('SHA-256', 16) },
      // Iterations 0 và salt toàn 0 + khóa toàn 0 là placeholder.
      { note: scramVerifier('SHA-256', 32, 0) },
      { note: `${scramLabel}-SHA-256$4096:${zeroSalt}$${zeroKey}:${zeroKey}` },
      { note: `${scramLabel}-SHA-256$4096:${'EXAMPLE'.repeat(4)}$${'x'.repeat(43)}=:${'x'.repeat(43)}=` },
      // SQL Server: ngắn, phiên bản lạ, thân toàn 0/lặp một byte.
      { note: '0x0102030405 là hằng số hex trong truy vấn' },
      { note: MSSQL1.slice(0, 40) },
      { note: `0x0300${hexBytes(synth(7, 24))}` },
      { note: `0x0100${'00'.repeat(24)}` },
      { note: `0x0200${'ab'.repeat(68)}` },
      // ASP.NET: base64 văn bản, header prf lạ, iter 0, cắt cụt,
      // salt/subkey toàn 0.
      { note: b64('Báo cáo chất lượng hồ sơ bệnh án tháng này') },
      { note: aspV3(9, 100000, 32) },
      { note: aspV3(1, 0, 32) },
      { note: ASP_V3.slice(0, 40) },
      {
        note: b64Bytes([
          1, ...u32be(1), ...u32be(100000), ...u32be(16),
          ...new Array(48).fill(0),
        ]),
      },
      { note: 'ASP.NET Identity dùng PBKDF2 với salt ngẫu nhiên' },
      { note: 'CCCD 079201001234, điện thoại 0901234567, limit=100' },
      { note: `mã máy ${keyId} đã escrow, ngày 2027-01-01 giờ 08:00` },
      {
        scramEnabled: true,
        hashAlgorithm: `${scramLabel}-SHA-256`,
        hashLength: 32,
        px: 0, flag: false, empty: [], nothing: null,
      },
      { data: '2027-01-01T08:00:00 INFO GetAppToken thành công px=0 limit=100' },
      { id: keyId, empty: [], nothing: null, px: 0, flag: false },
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

    const hidden = hide({ note: SCRAM256, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden })))
      .not.toContain(SCRAM_FRAGMENT);
    expect(hasNonNullSecretField({ meta: { note: MSSQL2 } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: SCRAM256 },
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
          i === 99 ? { ...r, note: SCRAM256 } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Dump verifier ${SCRAM256}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(SCRAM_FRAGMENT);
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: MSSQL2 } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
