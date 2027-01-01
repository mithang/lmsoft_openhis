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
 * mrqc vòng 50 S4 — residual vòng 49: URI xuất tài khoản xác
 * thực hai lớp otpauth-migration://offline?data=<base64
 * protobuf MigrationPayload chứa secret OTP mọi tài khoản>
 * nằm dưới khóa lành tính/giữa văn xuôi từng lọt nguyên vẹn vì
 * tham số mang tên generic data (otpauth://totp secret= đã
 * chặn từ vòng trước). Nay fail-closed mọi cửa
 * (guard/strip/schema, JSON trùng khóa/base64/một-nháy, YAML
 * block/query/XML, Map/prototype/function, Proxy giấu note)
 * theo ngữ cảnh scheme + data là vật liệu base64 đủ dài hoặc
 * protobuf MigrationPayload hợp lệ (kể cả bản cắt cụt dài,
 * scheme hoa/thường, dấu phân cách percent/entity/fullwidth/
 * escaped-slash, data không đứng đầu, fragment, ;/&amp;,
 * base64url, mã hóa percent hai lớp, giá trị xuống dòng).
 * Cùng họ credential trần tương đương: tên PresharedKey/psk
 * (WireGuard) dạng khóa object/cặp văn bản từng lọt vì không
 * chứa mảnh credential nào. Nhắc tên định dạng, data
 * rỗng/null/ngắn/placeholder EXAMPLE/x lặp, data= trên URL
 * https lành tính, otpauth không secret, PublicKey trần,
 * metadata presharedKeyLength/migrationEnabled, GUID/CCCD,
 * GetAppToken Token JWT, lưới người dùng limit=100, nhật ký
 * lành tính và []/0/null/false giữ nguyên. Fixture ghép mảnh
 * scheme + protobuf tổng hợp tính tại chỗ (secret bytes mẫu
 * xác định, không phải vật liệu thật), không commit URI/secret
 * dạng thật. Residual: payload migration trần không kèm
 * scheme (base64 protobuf đứng một mình mơ hồ với dữ liệu
 * nhị phân lành tính), mnemonic BIP39, khóa WireGuard trần
 * không nhãn (mơ hồ với PublicKey).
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

// Protobuf tổng hợp xác định, không phải vật liệu tài khoản thật.
function varint(n: number): number[] {
  const out: number[] = [];
  let v = n;
  do {
    let byte = v % 128;
    v = Math.floor(v / 128);
    if (v > 0) byte |= 128;
    out.push(byte);
  } while (v > 0);
  return out;
}
const lenField = (num: number, bytes: number[]) => [
  num * 8 + 2, ...varint(bytes.length), ...bytes,
];
const utf8 = (s: string) => [...Buffer.from(s, 'utf8')];
const synthSecret = (seed: number, length = 20) =>
  Array.from({ length }, (_, i) => (i * 37 + seed) % 256);

function otpParameters(seed: number, name: string, type = 2): number[] {
  return [
    ...lenField(1, synthSecret(seed)),
    ...lenField(2, utf8(name)),
    ...lenField(3, utf8('SyntheticIssuer')),
    4 * 8, 1, // algorithm SHA1
    5 * 8, 1, // digits SIX
    6 * 8, type, // type TOTP=2/HOTP=1
    ...(type === 1 ? [7 * 8, 7] : []), // counter
  ];
}

function migrationData(entries: number[][]): string {
  const payload = [
    ...entries.flatMap((entry) => lenField(1, entry)),
    2 * 8, 1, // version
    3 * 8, entries.length, // batch_size
    4 * 8, 0, // batch_index
    5 * 8, 42, // batch_id
  ];
  return Buffer.from(payload).toString('base64');
}

const scheme = ['otpauth', 'migration'].join('-');
const DATA = migrationData([otpParameters(11, 'synthetic-account')]);
const DATA2 = migrationData([
  otpParameters(23, 'synthetic-a'),
  otpParameters(59, 'synthetic-b', 1),
]);
const uri = (data: string) =>
  `${scheme}://offline?data=${encodeURIComponent(data)}`;
const URI = uri(DATA);
const FRAGMENT = DATA.slice(8, 32);

// [tên, giá trị chuỗi, mảnh đặc trưng để kiểm strip]
const URIS: Array<[string, string, string]> = [
  ['plain', URI, FRAGMENT],
  ['two-accounts', uri(DATA2), DATA2.slice(8, 32)],
  ['upper-scheme-data', `${scheme.toUpperCase()}://offline?DATA=${encodeURIComponent(DATA)}`, FRAGMENT],
  ['mixed-case', `OtpAuth-Migration://offline?Data=${encodeURIComponent(DATA)}`, FRAGMENT],
  ['data-not-first', `${scheme}://offline?batch=1&data=${encodeURIComponent(DATA)}`, FRAGMENT],
  ['trailing-params', `${URI}&foo=bar`, FRAGMENT],
  ['fragment', `${scheme}://offline#data=${encodeURIComponent(DATA)}`, FRAGMENT],
  ['no-slashes', `${scheme}:offline?data=${encodeURIComponent(DATA)}`, FRAGMENT],
  ['extra-slash', `${scheme}:///offline?data=${encodeURIComponent(DATA)}`, FRAGMENT],
  ['raw-base64', `${scheme}://offline?data=${DATA}`, FRAGMENT],
  ['base64url', `${scheme}://offline?data=${Buffer.from(DATA, 'base64').toString('base64url')}`, FRAGMENT],
  ['double-encoded', `${scheme}://offline?data=${encodeURIComponent(encodeURIComponent(DATA))}`, FRAGMENT],
  ['percent-separators', `${scheme}%3A%2F%2Foffline%3Fdata%3D${encodeURIComponent(DATA)}`, FRAGMENT],
  ['entity-separators', `${scheme}&#58;&#47;&#47;offline?data=${encodeURIComponent(DATA)}`, FRAGMENT],
  ['fullwidth-separators', `${scheme}：／／offline？data＝${encodeURIComponent(DATA)}`, FRAGMENT],
  ['escaped-slashes', `${scheme}:\\/\\/offline?data=${encodeURIComponent(DATA)}`, FRAGMENT],
  ['semicolon-sep', `${scheme}://offline?x=1;data=${encodeURIComponent(DATA)}`, FRAGMENT],
  ['amp-entity-sep', `${scheme}://offline?x=1&amp;data=${encodeURIComponent(DATA)}`, FRAGMENT],
  ['quoted-value', `${scheme}://offline?data="${encodeURIComponent(DATA)}"`, FRAGMENT],
  // Giá trị QR xuống dòng thụt lề giữa chừng.
  [
    'wrapped-value',
    `${scheme}://offline?data=${encodeURIComponent(DATA.slice(0, 40))}\n  ${encodeURIComponent(DATA.slice(40))}`,
    DATA.slice(44, 68),
  ],
  // Bản cắt cụt vẫn dài: vật liệu secret còn nguyên phần đầu.
  ['truncated-long', uri(DATA.slice(0, 64)), DATA.slice(8, 32)],
];

describe('mrqc r50 s4 — otpauth-migration + PresharedKey trần', () => {
  it('fixture đúng hình dạng protobuf migration', () => {
    const bytes = Buffer.from(DATA, 'base64');
    expect(bytes[0]).toBe(0x0a); // field 1 length-delimited
    expect(DATA.length).toBeGreaterThan(80);
    expect(new Set(DATA).size).toBeGreaterThanOrEqual(10);
    expect(URI).toContain('data=');
  });

  it('mọi dạng URI migration trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, value, fragment] of URIS) {
      expectBlocked({ note: `trước ${value} sau` }, fragment);
      expectBlocked({ meta: { item: { value } } }, fragment);
      void name;
    }
    expectBlocked(
      { note: `quét mã [nhập tài khoản](${URI}) để hoàn tất` },
      FRAGMENT,
    );
    expectBlocked(
      { items: ['lành tính', { note: uri(DATA2) }] },
      DATA2.slice(8, 32),
    );
    expectBlocked(
      { data: new Map<string, unknown>([['note', URI]]) },
      FRAGMENT,
    );
    expectBlocked(
      Object.assign(Object.create({ note: URI }), { px: 0 }),
      FRAGMENT,
    );
    const fn = Object.assign(() => null, { note: URI });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn })))
      .not.toContain(FRAGMENT);

    // Strip chỉ thay giá trị data, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${URI} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: `trước ${scheme}://offline?data=null sau limit=100`,
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: URI },
      }).success,
    ).toBe(false);
  });

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: URI }) }, FRAGMENT],
      // Khóa trùng: URI trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(URI)},"note":"lành tính"}` },
        FRAGMENT],
      [{ data: `{'note':'${URI}','note':'lành tính'}` }, FRAGMENT],
      [{ data: b64(URI) }, FRAGMENT],
      [{ data: b64(JSON.stringify({ note: uri(DATA2) })) },
        DATA2.slice(8, 32)],
      // YAML block scalar: thân URI xuống dòng thụt lề.
      [{ data: `note: |\n  ${URI}\npx: 0\n` }, FRAGMENT],
      [{ data: `note=${encodeURIComponent(URI)}&px=0` }, FRAGMENT],
      [{ data: `<note>${URI}</note>` }, FRAGMENT],
      [{ data: `<a href="${URI}">nhập</a>` }, FRAGMENT],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  });

  it('PresharedKey/psk khóa object và cặp văn bản bị chặn', () => {
    const wgKey = Buffer.from(synthSecret(7, 32)).toString('base64');
    const fragment = wgKey.slice(4, 20);
    expectBlocked({ presharedKey: wgKey }, fragment);
    expectBlocked({ PresharedKey: wgKey }, fragment);
    expectBlocked({ meta: { psk: wgKey } }, fragment);
    expectBlocked(
      { note: `[Peer]\nPresharedKey = ${wgKey}\nAllowedIPs = 10.0.0.2/32` },
      fragment,
    );
    expectBlocked({ note: `psk=${wgKey}` }, fragment);
    // PublicKey trần là định danh công khai, metadata giữ nguyên.
    expectBenign({ publicKey: wgKey, presharedKeyLength: 44, pskEnabled: true });
    expectBenign({ note: `PublicKey = ${wgKey}` });
    // Credential null không chặn guard; strip gỡ khóa credential
    // như mọi khóa bí mật, giữ []/0/null/false nghiệp vụ.
    expect(
      hasNonNullSecretField({ presharedKey: null, psk: null }),
    ).toBe(false);
    expect(
      stripPayload({ presharedKey: null, psk: null, px: 0, flag: false }),
    ).toEqual({ px: 0, flag: false });
  });

  it('nhắc định dạng/data placeholder/ngắn/URL lành tính/CCCD không chặn oan', () => {
    const keyId = ['3fa85f64', '5717', '4562', 'b3fc', '2c963f66', 'afa6']
      .join('-');
    const benignCases: unknown[] = [
      { note: `${scheme} là định dạng xuất tài khoản xác thực hai lớp` },
      { note: `${scheme}://offline?data=` },
      { note: `${scheme}://offline?data=null` },
      { note: `${scheme}://offline?data=abc123` },
      { note: `${scheme}://offline?data=<data>` },
      { note: `${scheme}://offline?data=${'EXAMPLE'.repeat(8)}` },
      { note: `${scheme}://offline?data=${'x'.repeat(64)}` },
      { note: `${scheme}://offline?data=${'A'.repeat(64)}` },
      // data= trên URL https lành tính không phải migration.
      { note: `https://example.com/export?data=${DATA}` },
      // otpauth không kèm secret chỉ là nhãn tài khoản.
      { note: 'otpauth://totp/SyntheticIssuer:acct?issuer=SyntheticIssuer' },
      { note: 'CCCD 079201001234, điện thoại 0901234567, limit=100' },
      { note: `mã máy ${keyId} đã escrow, ngày 2027-01-01 giờ 08:00` },
      {
        migrationEnabled: true,
        migrationDataLength: 0,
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

    const hidden = hide({ note: URI, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden })))
      .not.toContain(FRAGMENT);
    expect(hasNonNullSecretField({ meta: { note: uri(DATA2) } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: URI },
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
          i === 99 ? { ...r, note: URI } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Xuất tài khoản ${URI}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(FRAGMENT);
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: uri(DATA2) } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
