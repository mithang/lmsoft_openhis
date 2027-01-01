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
 * mrqc vòng 44 S4 — họ keystore/vault blob trần (residual vòng
 * 43): PKCS#12/PFX DER, Java KeyStore JKS/JCEKS, KeePass KDBX,
 * Kerberos keytab, DPAPI blob và Bitwarden CipherString nằm
 * dưới khóa lành tính/giữa văn xuôi từng lọt nguyên vẹn vì
 * không kèm tên credential và không dùng armor PEM. Nay nhận
 * diện theo magic + cấu trúc thân từng họ (PKCS#12 phải đúng
 * version 3 + ContentInfo data + AuthenticatedSafe parse được,
 * JKS/JCEKS phải có entry khóa riêng/bí mật vật liệu vừa
 * khung, KDBX đúng hai signature + version, keytab parse đúng
 * principal/enctype/khóa, DPAPI đúng version + provider GUID
 * + mô tả vừa khung, Bitwarden đúng type + kích thước
 * iv/ct/mac giải mã) rồi fail-closed mọi cửa (guard/strip/
 * schema, JSON trùng khóa/base64/một-nháy, YAML block/query/
 * XML, Map/prototype/function, Proxy giấu note). Nhắc tên định
 * dạng, truststore JKS chỉ chứng chỉ công khai, magic/version/
 * enctype sai, thân cắt cụt trước vật liệu, placeholder x lặp,
 * GetAppToken Token JWT, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên. Fixture sinh tại
 * chỗ từ mảng byte tổng hợp, ghép mảnh ngắn, không dùng khóa/
 * secret dạng thật. Residual: mnemonic BIP39 trần, khóa hex
 * trần mơ hồ (ETH/Monero), WireGuard/nsec trần, KDB 1.x,
 * BKS/UBER, OpenSSL Salted__/Chrome v10 blob trần,
 * Bitwarden type 0/3/4 một khối mơ hồ là họ khác,
 * chưa đóng.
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
const b64Bytes = (bytes: number[]) => Buffer.from(bytes).toString('base64');
const hexBytes = (bytes: number[]) => Buffer.from(bytes).toString('hex');
const wrap64 = (value: string) =>
  (value.match(/.{1,64}/g) ?? []).join('\n');
const u16be = (n: number) => [n >> 8 & 255, n & 255];
const u32be = (n: number) =>
  [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255];
const u32le = (n: number) =>
  [n & 255, n >>> 8 & 255, n >>> 16 & 255, n >>> 24 & 255];
const utfField = (s: string) => {
  const bytes = [...Buffer.from(s, 'utf8')];
  return [...u16be(bytes.length), ...bytes];
};
const lenField = (bytes: number[]) => [...u32be(bytes.length), ...bytes];

// --- PKCS#12 / PFX ----------------------------------------------
const tlv = (tag: number, content: number[]): number[] => {
  const length = content.length < 128
    ? [content.length]
    : content.length < 256
      ? [0x81, content.length]
      : [0x82, content.length >> 8, content.length & 255];
  return [tag, ...length, ...content];
};
const seq = (...children: number[][]) => tlv(0x30, children.flat());
const intDer = (bytes: number[]) => tlv(0x02, bytes);
const octet = (bytes: number[]) => tlv(0x04, bytes);
const oidDer = (arcs: number[]) => {
  const body = [40 * arcs[0] + arcs[1]];
  for (const arc of arcs.slice(2)) {
    const stack = [arc & 0x7f];
    let rest = arc >> 7;
    while (rest > 0) {
      stack.unshift((rest & 0x7f) | 0x80);
      rest >>= 7;
    }
    body.push(...stack);
  }
  return tlv(0x06, body);
};
const OID_DATA = [1, 2, 840, 113549, 1, 7, 1];
const OID_ENCRYPTED_DATA = [1, 2, 840, 113549, 1, 7, 6];
const OID_SIGNED_DATA = [1, 2, 840, 113549, 1, 7, 2];
const OID_SHA256 = [2, 16, 840, 1, 101, 3, 4, 2, 1];
const authSafe = seq(seq(
  oidDer(OID_ENCRYPTED_DATA),
  tlv(0xa0, octet(synth(96, 11))),
));
const pfxBytes = (version: number, oid: number[], safe: number[]) => seq(
  intDer([version]),
  seq(oidDer(oid), tlv(0xa0, octet(safe))),
  seq(
    seq(seq(oidDer(OID_SHA256), [0x05, 0x00]), octet(synth(32, 13))),
    octet(synth(16, 17)),
    intDer([0x01, 0x00, 0x00]),
  ),
);
const PKCS12 = b64Bytes(pfxBytes(3, OID_DATA, authSafe));
const PKCS12_HEX = hexBytes(pfxBytes(3, OID_DATA, authSafe));
const PKCS12_WRAPPED = wrap64(PKCS12);
const PKCS12_NO_MAC = b64Bytes(seq(
  intDer([3]),
  seq(oidDer(OID_DATA), tlv(0xa0, octet(authSafe))),
));

// --- JKS / JCEKS --------------------------------------------------
const jksCertEntry = (alias: string, seed: number) => [
  ...u32be(2),
  ...utfField(alias),
  ...synth(8, seed),
  ...utfField('X.509'),
  ...lenField(synth(64, seed + 1)),
];
const jksPrivateEntry = (alias: string, seed: number) => [
  ...u32be(1),
  ...utfField(alias),
  ...synth(8, seed),
  ...lenField(synth(96, seed + 1)),
  ...u32be(1),
  ...utfField('X.509'),
  ...lenField(synth(64, seed + 2)),
];
const keyStore = (
  magic: number[],
  version: number,
  entries: number[][],
) => [
  ...magic,
  ...u32be(version),
  ...u32be(entries.length),
  ...entries.flat(),
  ...synth(20, 23),
];
const JKS_MAGIC = [0xfe, 0xed, 0xfe, 0xed];
const JCEKS_MAGIC = [0xce, 0xce, 0xce, 0xce];
const JKS = b64Bytes(keyStore(JKS_MAGIC, 2, [
  jksPrivateEntry('synthetic', 29),
  jksCertEntry('public', 31),
]));
const JKS_HEX = hexBytes(keyStore(JKS_MAGIC, 2, [
  jksPrivateEntry('synthetic', 37),
]));
const JKS_WRAPPED = wrap64(JKS);
const JCEKS_SECRET = b64Bytes(keyStore(JCEKS_MAGIC, 2, [
  [
    ...u32be(3),
    ...utfField('synthetic'),
    ...synth(8, 41),
    ...lenField(synth(80, 43)),
  ],
]));
const JKS_CERT_FIRST = b64Bytes(keyStore(JKS_MAGIC, 2, [
  jksCertEntry('public', 139),
  jksPrivateEntry('synthetic', 149),
]));
const JKS_TRUSTSTORE = b64Bytes(keyStore(JKS_MAGIC, 2, [
  jksCertEntry('public', 47),
  jksCertEntry('public-2', 53),
]));

// --- KeePass KDBX ---------------------------------------------------
const keepass = (sig2: number, version: number, body: number) => [
  ...u32le(0x9aa2d903),
  ...u32le(sig2),
  ...u32le(version),
  ...synth(body, 59),
];
const KDBX4 = b64Bytes(keepass(0xb54bfb67, 0x00040000, 160));
const KDBX3_HEX = hexBytes(keepass(0xb54bfb67, 0x00030001, 128));
const KDBX_WRAPPED = wrap64(KDBX4);

// --- Kerberos keytab --------------------------------------------------
const counted = (s: string) => utfField(s);
const keytabEntry = (enctype: number, key: number[]) => {
  const body = [
    ...u16be(2),
    ...counted('EXAMPLE.VN'),
    ...counted('host'),
    ...counted('srv01.example.vn'),
    ...u32be(1),
    ...u32be(1_700_000_000),
    3,
    ...u16be(enctype),
    ...u16be(key.length),
    ...key,
    ...u32be(3),
  ];
  return [...u32be(body.length), ...body];
};
const KEYTAB = b64Bytes([
  0x05, 0x02,
  ...keytabEntry(18, synth(32, 61)),
  ...keytabEntry(17, synth(16, 67)),
]);
const KEYTAB_HEX = hexBytes([0x05, 0x02, ...keytabEntry(23, synth(16, 71))]);
const keytabV1Entry = () => {
  const body = [
    ...u16be(3),
    ...counted('EXAMPLE.VN'),
    ...counted('host'),
    ...counted('srv01.example.vn'),
    ...u32be(1_700_000_000),
    2,
    ...u16be(18),
    ...u16be(32),
    ...synth(32, 73),
  ];
  return [...u32be(body.length), ...body];
};
const KEYTAB_V1 = b64Bytes([0x05, 0x01, ...keytabV1Entry()]);
const KEYTAB_DELETED_FIRST = b64Bytes([
  0x05, 0x02,
  ...u32be(2 ** 32 - 20),
  ...synth(20, 151),
  ...keytabEntry(18, synth(32, 157)),
]);

// --- DPAPI blob -------------------------------------------------------
const DPAPI_PROVIDER_GUID = [
  0xd0, 0x8c, 0x9d, 0xdf, 0x01, 0x15, 0xd1, 0x11,
  0x8c, 0x7a, 0x00, 0xc0, 0x4f, 0xc2, 0x97, 0xeb,
];
const dpapiBytes = (guid: number[], tail: number) => {
  const description = [...Buffer.from('synthetic', 'utf16le')];
  return [
    ...u32le(1),
    ...guid,
    ...u32le(1),
    ...synth(16, 79),
    ...u32le(0),
    ...u32le(description.length),
    ...description,
    ...synth(tail, 83),
  ];
};
const DPAPI = b64Bytes(dpapiBytes(DPAPI_PROVIDER_GUID, 140));
const DPAPI_HEX = hexBytes(dpapiBytes(DPAPI_PROVIDER_GUID, 120));
const DPAPI_WRAPPED = wrap64(DPAPI);

// --- Bitwarden CipherString -------------------------------------------
const BW_IV = b64Bytes(synth(16, 89));
const BW_CT = b64Bytes(synth(64, 97));
const BW_MAC = b64Bytes(synth(32, 101));
const BITWARDEN2 = `2.${BW_IV}|${BW_CT}|${BW_MAC}`;
const BITWARDEN1 = `1.${BW_IV}|${b64Bytes(synth(32, 103))}|${BW_MAC}`;
const BITWARDEN5 = `5.${b64Bytes(synth(256, 107))}|${BW_MAC}`;

// [tên, giá trị, mảnh một dòng đặc trưng để kiểm strip]
const BLOBS: Array<[string, string, string]> = [
  ['pkcs12', PKCS12, PKCS12.slice(0, 64)],
  ['pkcs12-hex', PKCS12_HEX, PKCS12_HEX.slice(0, 80)],
  ['pkcs12-wrapped', PKCS12_WRAPPED, PKCS12.slice(0, 64)],
  ['pkcs12-no-mac', PKCS12_NO_MAC, PKCS12_NO_MAC.slice(0, 64)],
  ['jks', JKS, JKS.slice(0, 64)],
  ['jks-hex', JKS_HEX, JKS_HEX.slice(0, 80)],
  ['jks-wrapped', JKS_WRAPPED, JKS.slice(0, 64)],
  ['jceks-secret', JCEKS_SECRET, JCEKS_SECRET.slice(0, 64)],
  ['jks-cert-first', JKS_CERT_FIRST, JKS_CERT_FIRST.slice(0, 64)],
  ['kdbx4', KDBX4, KDBX4.slice(0, 64)],
  ['kdbx3-hex', KDBX3_HEX, KDBX3_HEX.slice(0, 80)],
  ['kdbx-wrapped', KDBX_WRAPPED, KDBX4.slice(0, 64)],
  ['keytab', KEYTAB, KEYTAB.slice(0, 64)],
  ['keytab-hex', KEYTAB_HEX, KEYTAB_HEX.slice(0, 80)],
  ['keytab-v1', KEYTAB_V1, KEYTAB_V1.slice(0, 64)],
  ['keytab-deleted-first', KEYTAB_DELETED_FIRST,
    KEYTAB_DELETED_FIRST.slice(0, 64)],
  ['dpapi', DPAPI, DPAPI.slice(0, 64)],
  ['dpapi-hex', DPAPI_HEX, DPAPI_HEX.slice(0, 80)],
  ['dpapi-wrapped', DPAPI_WRAPPED, DPAPI.slice(0, 64)],
  ['bitwarden2', BITWARDEN2, BW_CT],
  ['bitwarden1', BITWARDEN1, BW_MAC],
  ['bitwarden5', BITWARDEN5, BW_MAC],
];

describe('mrqc r44 s4 — keystore/vault blob trần', () => {
  it('fixture đúng hình dạng từng họ', () => {
    expect(JKS.startsWith('/u3+7Q')).toBe(true);
    expect(JCEKS_SECRET.startsWith('zs7Ozg')).toBe(true);
    expect(KDBX4.startsWith('A9mim')).toBe(true);
    expect(KEYTAB.startsWith('BQI')).toBe(true);
    expect(DPAPI.startsWith('AQAAANCMnd8B')).toBe(true);
    expect(BITWARDEN2.startsWith('2.')).toBe(true);
    expect(BITWARDEN2.split('|')).toHaveLength(3);
  });

  it('mọi họ blob trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, value, fragment] of BLOBS) {
      expectBlocked({ note: `trước ${value} sau` }, fragment);
      expectBlocked({ meta: { item: { value } } }, fragment);
      void name;
    }
    expectBlocked({ items: ['lành tính', { note: JKS }] },
      JKS.slice(0, 64));
    expectBlocked(
      { data: new Map<string, unknown>([['note', KDBX4]]) },
      KDBX4.slice(0, 64),
    );
    expectBlocked(
      Object.assign(Object.create({ note: DPAPI }), { px: 0 }),
      DPAPI.slice(0, 64),
    );
    const fn = Object.assign(() => null, { note: BITWARDEN2 });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn })))
      .not.toContain(BW_CT);

    // Strip chỉ thay đoạn blob, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${BITWARDEN2} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước null sau limit=100',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      stripPayload({ note: `đầu\n${PKCS12_WRAPPED}\ncuối limit=100` }).note,
    ).toBe('đầu\nnull\ncuối limit=100');
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: JKS },
      }).success,
    ).toBe(false);
  });

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: JKS }) }, JKS.slice(0, 64)],
      // Khóa trùng: blob trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(PKCS12)},"note":"lành tính"}` },
        PKCS12.slice(0, 64)],
      [{ data: `{"note":"${BITWARDEN2}","note":"lành tính"}` }, BW_CT],
      [{ data: `{"note":"${KDBX4}","note":"lành tính"}` },
        KDBX4.slice(0, 64)],
      [{ data: `{'note':'${DPAPI}','note':'lành tính'}` },
        DPAPI.slice(0, 64)],
      [{ data: b64(KEYTAB) }, KEYTAB.slice(0, 64)],
      [{ data: b64(JSON.stringify({ note: BITWARDEN2 })) }, BW_CT],
      // YAML block scalar: thân blob xuống dòng thụt lề hai khoảng trắng.
      [{ data: 'note: |\n' +
        PKCS12_WRAPPED.split('\n').map((l) => '  ' + l).join('\n') +
        '\npx: 0\n' },
        PKCS12.slice(0, 64)],
      [{ data: `note=${encodeURIComponent(BITWARDEN2)}&px=0` }, BW_CT],
      [{ data: `<note>${DPAPI}</note>` }, DPAPI.slice(0, 64)],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  });

  it('nhắc tên/truststore/magic sai/cắt cụt/placeholder không chặn oan', () => {
    const benignCases: unknown[] = [
      // Nhắc tên định dạng không kèm vật liệu.
      { note: 'chính sách cấm lưu PKCS#12, JKS, KeePass, keytab, DPAPI, Bitwarden trong hồ sơ' },
      // Truststore JKS chỉ chứng chỉ công khai.
      { note: `truststore ${JKS_TRUSTSTORE} công khai` },
      // PKCS#12 sai version / sai OID / AuthenticatedSafe quá ngắn.
      { note: b64Bytes(pfxBytes(2, OID_DATA, authSafe)) },
      { note: b64Bytes(pfxBytes(3, OID_SIGNED_DATA, authSafe)) },
      { note: b64Bytes(pfxBytes(3, OID_DATA, octet(synth(8, 109)))) },
      { note: PKCS12.slice(0, 80) },
      // JKS sai version / entry khóa riêng cắt cụt trước vật liệu.
      { note: b64Bytes(keyStore(JKS_MAGIC, 1, [
        jksPrivateEntry('synthetic', 113),
      ])) },
      { note: JKS.slice(0, 72) },
      // KeePass sai signature thứ hai / version lạ / cắt cụt.
      { note: b64Bytes(keepass(0xb54bfb60, 0x00040000, 160)) },
      { note: b64Bytes(keepass(0xb54bfb67, 0x00090000, 160)) },
      { note: KDBX4.slice(0, 64) },
      // Keytab enctype lạ / khóa rỗng / thân ngẫu nhiên sau magic.
      { note: b64Bytes([0x05, 0x02, ...keytabEntry(99, synth(32, 127))]) },
      { note: b64Bytes([0x05, 0x02, ...keytabEntry(18, [])]) },
      { note: b64Bytes([0x05, 0x02, ...synth(96, 131)]) },
      // DPAPI cắt cụt / provider GUID sai một byte.
      { note: DPAPI.slice(0, 80) },
      { note: b64Bytes(dpapiBytes(
        DPAPI_PROVIDER_GUID.map((byte, i) => i === 15 ? byte ^ 1 : byte),
        140,
      )) },
      // Bitwarden type lạ / mac sai kích thước / placeholder x lặp.
      { note: `9.${BW_IV}|${BW_CT}|${BW_MAC}` },
      { note: `2.${BW_IV}|${BW_CT}|${b64Bytes(synth(16, 137))}` },
      { note: `2.${'x'.repeat(24)}|${'x'.repeat(88)}|${'x'.repeat(44)}` },
      { note: 'phiên bản 2.0.1 phát hành limit=100' },
      {
        keystoreType: 'JKS',
        blobLength: 2048,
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

    const hidden = hide({ note: JKS, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden })))
      .not.toContain(JKS.slice(0, 64));
    expect(hasNonNullSecretField({ meta: { note: KDBX4 } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: JKS },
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
          i === 99 ? { ...r, note: JKS } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Blob ${BITWARDEN2}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(BW_CT);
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: KDBX4 } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
