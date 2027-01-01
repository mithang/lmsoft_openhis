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
 * mrqc vòng 40 S4 — họ hash mật khẩu định dạng cố định trần
 * (bcrypt $2b$12$…, argon2 PHC $argon2id$v=19$m=…, scrypt PHC,
 * Unix crypt $1$/$5$/$6$/$apr1$/$y$, phpass $P$, Drupal $S$,
 * Django pbkdf2_sha256$…/bcrypt_sha256$$2b$…, Werkzeug
 * scrypt:/pbkdf2:sha256:, LDAP {SSHA}/{SMD5}, MySQL native
 * *<40 hex>, PostgreSQL md5<32 hex>) nằm dưới khóa lành tính/
 * giữa văn xuôi/log từng lọt nguyên vẹn qua guard/strip/schema
 * vì scanner theo tên khóa không thấy tên credential và token
 * vendor vòng 37 không nhận các tiền tố hash này. Hash là vật
 * liệu credential (offline cracking) nên fail-closed mọi cửa,
 * strip thay đúng đoạn hash giữ văn quanh (limit=100). Nhắc tên
 * thuật toán, hash cắt cụt/thân ngắn, placeholder thân x lặp/
 * EXAMPLE, metadata hashAlgorithm/hashLength, hash null/rỗng,
 * []/0/null/false, GetAppToken Token JWT, lưới người dùng
 * limit=100 và nhật ký lành tính giữ nguyên. Residual: hash
 * trần không tiền tố định dạng (sha256 hex trần, NTLM 32 hex,
 * ASP.NET Identity base64) mơ hồ với checksum/mã định danh là
 * họ khác.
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

// Fixture ghép mảnh: không commit chuỗi credential giả nguyên văn.
const BCRYPT =
  '$2b$12$' + 'abcdefghijklmnopqrstuu' + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ01234';
const BCRYPT_Y =
  '$2y$10$' + 'N9qo8uLOickgx2ZMRZoMye' + 'IjZAgcfl7p92ldGxad68LJZdL17lhWy';
const ARGON2 =
  '$argon2id$v=19$m=65536,t=3,p=4$' +
  'c29tZXNhbHRmb3J0ZXN0aW5n' + '$' +
  'RdescudvJCsgt3ub' + 'b+dWRWJTmaaJObG' + 'aGVsbG93b3JsZA';
const ARGON2_I =
  '$argon2i$v=19$m=4096,t=3,p=1$' + 'c2FsdHNhbHRzYWx0' + '$' +
  'aGFzaHZhbHVlZm9ydGVzdGluZ3B1cnBvc2Vz';
const SCRYPT_PHC =
  '$scrypt$ln=14,r=8,p=1$' + 'c2FsdHNhbHRzYWx0c2FsdA' + '$' +
  'aGFzaHZhbHVlZm9ydGVzdGluZ3B1cnBvc2Vzb25seQ';
const SHA512CRYPT =
  '$6$rounds=5000$saltstring$' +
  'svn8UoSVapNtMuq1ukKS4tPQd8iKwSMHWjl/O817G3uBnIFNjnQJu' +
  'esIghBHBeL1JBPv6XQ6J3K4L5M6N7OP0Q';
const SHA256CRYPT =
  '$5$rounds=5000$saltstring$' +
  '5B8vYYiY.CVt1RlTTf8KbXBH3hsxY/GNooZaBBGWEc5';
const MD5CRYPT = '$1$salt1234$' + 'aB3dE5gH7jK9mN1pQ3sT5u';
const APR1 = '$apr1$salt1234$' + 'xY9wV8uT7sR6qP5oN4mL3k';
const YESCRYPT =
  '$y$j9T$' + 'c2FsdHNhbHRzYWx0c2FsdA' + '$' +
  'aGFzaHZhbHVlZm9ydGVzdGluZ3B1cnBvc2Vzb25seTEyMzQ1Njc4OTA';
const PHPASS = '$P$B' + 'aB3dE5gH7jK9mN1pQ3sT5uV7wX9yZ1a';
const DRUPAL = '$S$' + 'DaB3dE5gH7jK9mN1pQ3sT5uV7wX9yZ1aB3dE5gH7jK9mN1pQ3sT5';
const DJANGO_PBKDF2 =
  'pbkdf2_sha256$600000$salt1234abcd$' +
  'aB3dE5gH7jK9mN1pQ3sT5uV7wX9yZ1aB3dE5gH7jK8=';
const DJANGO_BCRYPT = 'bcrypt_sha256$' + BCRYPT;
const WERKZEUG_SCRYPT =
  'scrypt:32768:8:1$salt1234abcd$' +
  'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90' +
  'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90';
const WERKZEUG_PBKDF2 =
  'pbkdf2:sha256:600000$salt1234abcd$' +
  'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90';
const LDAP_SSHA = '{SSHA}' + 'aGFzaHZhbHVlZm9ydGVzdGluZ3B1cnBvc2Vzc2FsdA==';
const LDAP_SMD5 = '{SMD5}' + 'aGFzaHZhbHVlZm9ydGVzdGluZ3B1cnBvc2Vz';
const MYSQL_NATIVE = '*' + 'A1B2C3D4E5F60718293A4B5C6D7E8F90A1B2C3D4';
const PG_MD5 = 'md5' + 'a1b2c3d4e5f60718293a4b5c6d7e8f90';

const HASHES: Array<[string, string]> = [
  ['bcrypt', BCRYPT],
  ['bcrypt-y', BCRYPT_Y],
  ['argon2id', ARGON2],
  ['argon2i', ARGON2_I],
  ['scrypt-phc', SCRYPT_PHC],
  ['sha512crypt', SHA512CRYPT],
  ['sha256crypt', SHA256CRYPT],
  ['md5crypt', MD5CRYPT],
  ['apr1', APR1],
  ['yescrypt', YESCRYPT],
  ['phpass', PHPASS],
  ['drupal', DRUPAL],
  ['django-pbkdf2', DJANGO_PBKDF2],
  ['django-bcrypt', DJANGO_BCRYPT],
  ['werkzeug-scrypt', WERKZEUG_SCRYPT],
  ['werkzeug-pbkdf2', WERKZEUG_PBKDF2],
  ['ldap-ssha', LDAP_SSHA],
  ['ldap-smd5', LDAP_SMD5],
  ['mysql-native', MYSQL_NATIVE],
  ['pg-md5', PG_MD5],
];

describe('mrqc r40 s4 — hash mật khẩu định dạng cố định trần', () => {
  it('mọi định dạng hash trong văn xuôi/khóa lành tính bị chặn, strip đúng đoạn', () => {
    for (const [name, hash] of HASHES) {
      expectBlocked({ note: `dump ${name}: ${hash} hết` }, hash);
      expectBlocked({ meta: { item: { value: hash } } }, hash);
    }
    expectBlocked({ items: ['lành tính', { note: BCRYPT }] }, BCRYPT);
    expectBlocked(
      { data: new Map<string, unknown>([['note', ARGON2]]) },
      ARGON2,
    );
    expectBlocked(
      Object.assign(Object.create({ note: SHA512CRYPT }), { px: 0 }),
      SHA512CRYPT,
    );
    const fn = Object.assign(() => null, { note: BCRYPT });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(BCRYPT);

    // Strip chỉ thay đoạn hash, giữ văn + []/0/null/false quanh.
    expect(
      stripPayload({
        note: `trước ${BCRYPT} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước null sau limit=100',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: ARGON2 },
      }).success,
    ).toBe(false);
  });

  it('bọc JSON trùng khóa/base64/một-nháy/YAML/query/XML bị chặn', () => {
    const cases: Array<[unknown, string]> = [
      [{ data: JSON.stringify({ note: BCRYPT }) }, BCRYPT],
      // Khóa trùng: hash trước, lành tính sau che bản parse.
      [{ data: `{"note":"${BCRYPT}","note":"lành tính"}` }, BCRYPT],
      [{ data: `{'note':'${ARGON2}','note':'lành tính'}` }, ARGON2],
      [{ data: b64(BCRYPT) }, BCRYPT],
      [{ data: b64(JSON.stringify({ note: SHA512CRYPT })) }, SHA512CRYPT],
      [{ data: `note: ${DJANGO_PBKDF2}\npx: 0\n` }, DJANGO_PBKDF2],
      [{ data: `note=${encodeURIComponent(BCRYPT)}&px=0` }, BCRYPT],
      [{ data: `<note>${LDAP_SSHA}</note>` }, LDAP_SSHA],
      [{ data: `{"note":"${WERKZEUG_PBKDF2}"}` }, WERKZEUG_PBKDF2],
    ];
    for (const [payload, hash] of cases) expectBlocked(payload, hash);
  });

  it('nhắc thuật toán/cắt cụt/placeholder/metadata lành tính không chặn oan', () => {
    const benignCases: unknown[] = [
      { note: 'hệ thống dùng bcrypt và argon2id để băm mật khẩu', px: 0 },
      { note: 'nâng cost bcrypt lên 12, scrypt ln=14 trong cấu hình', flag: false },
      { note: 'định dạng $2b$12$ là tiền tố bcrypt, $6$ là sha512crypt' },
      { note: '$2b$12$ngan' },
      { note: '$argon2id$v=19$m=65536,t=3,p=4$' },
      { note: '$2b$12$' + 'x'.repeat(53) + ' là placeholder tài liệu' },
      { note: '$6$saltstring$' + 'x'.repeat(86) },
      { note: 'pbkdf2_sha256$600000$salt$' + 'x'.repeat(44) },
      { note: 'ví dụ EXAMPLE: $2b$12$' + 'EXAMPLE'.repeat(8).slice(0, 53) },
      { note: '{SSHA} là scheme LDAP, {SMD5} đã cũ' },
      { note: 'checksum md5 của tệp đính kèm đã khớp', px: 0 },
      {
        hashAlgorithm: 'bcrypt',
        hashLength: 60,
        hash: null,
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

    // Khóa lành tính bị giấu khỏi ownKeys là residual chung các
    // vòng trước; cửa strip/snapshot chốt bản sao nên không lộ.
    const hidden = hide({ note: BCRYPT, px: 0 }, ['px']);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(BCRYPT);
    expect(hasNonNullSecretField({ meta: { note: BCRYPT } })).toBe(true);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: BCRYPT },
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
          i === 99 ? { ...r, note: BCRYPT } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Dump hash ${BCRYPT}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(BCRYPT);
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: ARGON2 } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
