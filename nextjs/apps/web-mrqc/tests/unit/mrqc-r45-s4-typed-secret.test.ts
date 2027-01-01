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
 * mrqc vòng 45 S4 — họ blob mã hóa đối xứng trần có magic
 * (residual vòng 44): OpenSSL/CryptoJS "Salted__" + salt 8
 * byte + thân mã hóa bội khối 16, và Chromium os_crypt
 * v10/v11/v20 + nonce 12 byte + thân AES-GCM kèm tag 16 byte,
 * dạng base64/base64url/hex (kể cả literal X'...' kiểu dump
 * SQLite) hoặc base64 xuống dòng, nằm dưới khóa lành tính/
 * giữa văn xuôi từng lọt nguyên vẹn vì không kèm tên
 * credential và không dùng armor PEM. Nay nhận diện theo
 * magic + cấu trúc thân (đủ dài tối thiểu, thân Salted bội
 * 16, đuôi không toàn 0/toàn ký tự in được/chu kỳ ngắn kiểu
 * placeholder) rồi fail-closed mọi cửa (guard/strip/schema,
 * JSON trùng khóa/base64/một-nháy, YAML block/query/XML,
 * Map/prototype/function, Proxy giấu note). Nhắc tên định
 * dạng, magic/version sai, thân cắt cụt/lệch khối, salt/đuôi
 * toàn 0, placeholder x lặp, base64 của văn bản lành tính mở
 * đầu v10/Salted__, GetAppToken Token JWT, lưới người dùng
 * limit=100, nhật ký lành tính và []/0/null/false giữ nguyên.
 * Fixture sinh tại chỗ từ mảng byte tổng hợp, magic ghép
 * mảnh ngắn, không dùng khóa/secret dạng thật. Residual:
 * mnemonic BIP39 trần, khóa hex trần mơ hồ (ETH/Monero),
 * WireGuard/nsec trần, KDB 1.x, BKS/UBER, Bitwarden type
 * 0/3/4 một khối mơ hồ, Salted thân stream-cipher không bội
 * 16 và os_crypt plaintext dưới 8 byte là họ khác, chưa đóng.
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
const ascii = (s: string) => [...Buffer.from(s, 'utf8')];
const wrapAt = (value: string, width: number) =>
  (value.match(new RegExp(`.{1,${width}}`, 'g')) ?? []).join('\n');
const urlSafe = (value: string) =>
  value.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// --- OpenSSL/CryptoJS Salted__ -----------------------------------
// Magic ghép mảnh: "Salt" + "ed" + "__" + salt 8 + thân bội 16.
const SALTED_MAGIC = ['Salt', 'ed', '__'].join('');
const saltedBytes = (salt: number[], body: number[]) => [
  ...ascii(SALTED_MAGIC), ...salt, ...body,
];
const SALTED = b64Bytes(saltedBytes(synth(8, 11), synth(48, 13)));
const SALTED_MIN = b64Bytes(saltedBytes(synth(8, 17), synth(16, 19)));
const SALTED_HEX = hexBytes(saltedBytes(synth(8, 23), synth(32, 29)));
const SALTED_WRAPPED = wrapAt(SALTED, 64);
const SALTED_URLSAFE = urlSafe(SALTED);

// --- Chromium os_crypt v10/v11/v20 -------------------------------
// Tiền tố ghép mảnh: "v" + số phiên bản + nonce 12 + thân + tag 16.
const osCryptBytes = (version: string, plain: number, seed: number) => [
  ...ascii(['v', version].join('')),
  ...synth(12, seed),
  ...synth(plain + 16, seed + 2),
];
const OSCRYPT10 = b64Bytes(osCryptBytes('10', 24, 31));
const OSCRYPT11 = b64Bytes(osCryptBytes('11', 16, 37));
const OSCRYPT20 = b64Bytes(osCryptBytes('20', 32, 41));
const OSCRYPT_MIN = b64Bytes(osCryptBytes('10', 8, 43));
const OSCRYPT_HEX = hexBytes(osCryptBytes('10', 24, 47));
const OSCRYPT_WRAPPED = wrapAt(OSCRYPT_MIN, 40);
const OSCRYPT_URLSAFE = urlSafe(OSCRYPT20);

// [tên, giá trị, mảnh một dòng đặc trưng để kiểm strip]
const BLOBS: Array<[string, string, string]> = [
  ['salted', SALTED, SALTED.slice(0, 64)],
  ['salted-min', SALTED_MIN, SALTED_MIN.slice(0, 40)],
  ['salted-hex', SALTED_HEX, SALTED_HEX.slice(0, 80)],
  ['salted-wrapped', SALTED_WRAPPED, SALTED.slice(0, 64)],
  ['salted-urlsafe', SALTED_URLSAFE, SALTED_URLSAFE.slice(0, 64)],
  ['oscrypt10', OSCRYPT10, OSCRYPT10.slice(0, 64)],
  ['oscrypt11', OSCRYPT11, OSCRYPT11.slice(0, 56)],
  ['oscrypt20', OSCRYPT20, OSCRYPT20.slice(0, 64)],
  ['oscrypt-min', OSCRYPT_MIN, OSCRYPT_MIN.slice(0, 48)],
  ['oscrypt-hex', OSCRYPT_HEX, OSCRYPT_HEX.slice(0, 80)],
  ['oscrypt-wrapped', OSCRYPT_WRAPPED, OSCRYPT_MIN.slice(0, 40)],
  ['oscrypt-urlsafe', OSCRYPT_URLSAFE, OSCRYPT_URLSAFE.slice(0, 64)],
];

describe('mrqc r45 s4 — blob Salted__/os_crypt trần', () => {
  it('fixture đúng hình dạng từng họ', () => {
    expect(SALTED.startsWith(['U2Fs', 'dGVk', 'X1'].join(''))).toBe(true);
    expect(SALTED_MIN).toHaveLength(44);
    expect(SALTED_HEX.startsWith(['53616c', '746564', '5f5f'].join('')))
      .toBe(true);
    expect(OSCRYPT10.startsWith(['dj', 'Ew'].join(''))).toBe(true);
    expect(OSCRYPT11.startsWith(['dj', 'Ex'].join(''))).toBe(true);
    expect(OSCRYPT20.startsWith(['dj', 'Iw'].join(''))).toBe(true);
    expect(OSCRYPT_MIN).toHaveLength(52);
    expect(OSCRYPT_HEX.startsWith(['76', '31', '30'].join(''))).toBe(true);
  });

  it('mọi họ blob trong văn xuôi/khóa lành tính bị chặn', () => {
    for (const [name, value, fragment] of BLOBS) {
      expectBlocked({ note: `trước ${value} sau` }, fragment);
      expectBlocked({ meta: { item: { value } } }, fragment);
      void name;
    }
    // Literal blob kiểu dump SQLite X'<hex>'.
    expectBlocked(
      { note: `giá trị X'${OSCRYPT_HEX}' trong bản dump` },
      OSCRYPT_HEX.slice(0, 80),
    );
    expectBlocked({ items: ['lành tính', { note: SALTED }] },
      SALTED.slice(0, 64));
    expectBlocked(
      { data: new Map<string, unknown>([['note', OSCRYPT10]]) },
      OSCRYPT10.slice(0, 64),
    );
    expectBlocked(
      Object.assign(Object.create({ note: SALTED_MIN }), { px: 0 }),
      SALTED_MIN.slice(0, 40),
    );
    const fn = Object.assign(() => null, { note: OSCRYPT20 });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn })))
      .not.toContain(OSCRYPT20.slice(0, 64));

    // Strip chỉ thay đoạn blob, giữ văn + []/0/null/false.
    expect(
      stripPayload({
        note: `trước ${OSCRYPT10} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước null sau limit=100',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      stripPayload({ note: `đầu\n${SALTED_WRAPPED}\ncuối limit=100` }).note,
    ).toBe('đầu\nnull\ncuối limit=100');
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: SALTED },
      }).success,
    ).toBe(false);
  });

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: SALTED }) }, SALTED.slice(0, 64)],
      // Khóa trùng: blob trước, lành tính sau che bản parse.
      [{ data: `{"note":${JSON.stringify(OSCRYPT10)},"note":"lành tính"}` },
        OSCRYPT10.slice(0, 64)],
      [{ data: `{"note":"${SALTED_MIN}","note":"lành tính"}` },
        SALTED_MIN.slice(0, 40)],
      [{ data: `{'note':'${OSCRYPT11}','note':'lành tính'}` },
        OSCRYPT11.slice(0, 56)],
      [{ data: b64(OSCRYPT20) }, OSCRYPT20.slice(0, 64)],
      [{ data: b64(JSON.stringify({ note: SALTED })) },
        SALTED.slice(0, 64)],
      // YAML block scalar: thân blob xuống dòng thụt lề hai khoảng trắng.
      [{ data: 'note: |\n' +
        SALTED_WRAPPED.split('\n').map((l) => '  ' + l).join('\n') +
        '\npx: 0\n' },
        SALTED.slice(0, 64)],
      [{ data: `note=${encodeURIComponent(OSCRYPT10)}&px=0` },
        OSCRYPT10.slice(0, 64)],
      [{ data: `<note>${SALTED_HEX}</note>` }, SALTED_HEX.slice(0, 80)],
    ];
    for (const [payload, fragment] of cases) expectBlocked(payload, fragment);
  });

  it('nhắc tên/magic sai/cắt cụt/placeholder không chặn oan', () => {
    // Base64 của văn bản lành tính mở đầu bằng magic: đuôi toàn
    // ký tự in được nên không phải thân mã hóa.
    const benignSaltedText =
      `${SALTED_MAGIC} is the OpenSSL magic header in the runbook`
        .padEnd(80, '.');
    expect(benignSaltedText).toHaveLength(80);
    const benignCases: unknown[] = [
      // Nhắc tên định dạng không kèm vật liệu.
      { note: `chính sách cấm lưu định dạng ${SALTED_MAGIC} và os_crypt v10 trong hồ sơ` },
      { note: 'phiên bản v10.2.3 phát hành limit=100' },
      { note: b64('v10 release notes for department K01 with limit=100 rows and routine maintenance') },
      { note: b64(benignSaltedText) },
      // Salted sai magic / thân lệch khối 16 / cắt cụt.
      { note: b64Bytes([...ascii('Salted_!'), ...synth(8, 53), ...synth(32, 59)]) },
      { note: b64Bytes(saltedBytes(synth(8, 61), synth(20, 67))) },
      { note: SALTED.slice(0, 40) },
      // Salt toàn 0 / thân toàn 0 / placeholder x lặp.
      { note: b64Bytes(saltedBytes(new Array(8).fill(0), synth(32, 71))) },
      { note: b64Bytes(saltedBytes(synth(8, 73), new Array(32).fill(0))) },
      { note: ['U2Fs', 'dGVk', 'X1'].join('') + 'x'.repeat(64) },
      // os_crypt phiên bản lạ / quá ngắn / đuôi toàn 0 / placeholder.
      { note: b64Bytes(osCryptBytes('12', 24, 79)) },
      { note: b64Bytes(osCryptBytes('09', 24, 83)) },
      { note: b64Bytes(osCryptBytes('10', 0, 89)) },
      { note: b64Bytes(osCryptBytes('10', 7, 97)) },
      { note: b64Bytes([...ascii('v10'), ...new Array(40).fill(0)]) },
      { note: ['dj', 'Ew'].join('') + 'x'.repeat(56) },
      { note: OSCRYPT10.slice(0, 44) },
      {
        blobType: 'os_crypt',
        blobLength: 55,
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

    const hidden = hide({ note: SALTED, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden })))
      .not.toContain(SALTED.slice(0, 64));
    expect(hasNonNullSecretField({ meta: { note: OSCRYPT10 } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: SALTED },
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
          i === 99 ? { ...r, note: OSCRYPT10 } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Blob ${SALTED}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(SALTED.slice(0, 64));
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: OSCRYPT10 } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
