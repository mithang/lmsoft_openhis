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
 * mrqc vòng 38 S4 — residual vòng 36/37: (1) cặp khoảng trắng
 * tự do trong văn xuôi/log (token <giá trị>, password is ...,
 * mật khẩu là ..., api key <giá trị>) không kèm cờ CLI/ENV;
 * (2) tên credential nhiều từ dạng code ngoài danh sách
 * (recoveryCode/backupCode/verificationCode/securityCode/
 * resetCode/activationCode/pairingCode/oneTimeCode/
 * confirmationCode/authenticationCode/accessCode/passcode/
 * seedPhrase/mnemonic + mã khôi phục/mã dự phòng/mã xác minh/
 * mã kích hoạt) ở khóa object/JSON/container/prose; (3) cờ
 * ngắn -p trong ngữ cảnh lệnh mật khẩu (mysql/mariadb/
 * mysqldump -p<giá trị>, docker login -p <giá trị>); (4) token
 * không tiền tố trong path URL sau đoạn khóa credential
 * (/reset/<giá trị>, /verify/<mã số>, /auth/token/<giá trị>).
 * Cả bốn họ từng lọt nguyên vẹn qua guard/strip/schema vì
 * scanner chỉ nhận dấu phân cách tường minh/tên credential đã
 * liệt kê/query string. Nay fail-closed mọi cửa, strip thay
 * đúng span giá trị giữ văn xuôi + []/0/null/false quanh.
 * Mô tả/status tiếng Việt-Anh (token expired, password policy,
 * mật khẩu đã hết hạn, recovery code là gì), metadata
 * recoveryCodeLength/verificationCodeType, ssh/psql -p cổng,
 * mysql -p nhắc nhập, path lành tính (/auth/login,
 * /patients/<GUID>, /reset/password), GetAppToken Token JWT,
 * lưới người dùng limit=100 và nhật ký lành tính giữ nguyên.
 * Residual: giá trị trần một từ thường không số/ký hiệu sau tên
 * credential trong văn xuôi (password correcthorsebattery),
 * -p của lệnh ngoài danh sách ngữ cảnh, token path sau đoạn
 * khóa ngoài danh sách và tên credential ngoài danh sách mới
 * là họ khác, chưa đóng ở vòng này.
 */
const SECRET = 'SECRETVAL9x';
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');

function expectBlocked(payload: unknown, secret: string = SECRET) {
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

describe('mrqc r38 s4 — cặp khoảng trắng tự do + tên code nhiều từ', () => {
  it('cặp khoảng trắng tự do/copula trong văn xuôi bị chặn, strip đúng span', () => {
    const cases: unknown[] = [
      { note: `ghi chú token ${SECRET} xong` },
      { note: `password ${SECRET} của admin` },
      { note: `the password is ${SECRET} please rotate` },
      { note: `mật khẩu là ${SECRET} của khoa nội` },
      { note: `api key ${SECRET} cấp cho HIS` },
      { note: `session ${SECRET} hết hạn sau 30 phút` },
      { note: `recovery code ${SECRET} dùng một lần` },
      { note: `mã khôi phục ${SECRET} đã cấp` },
      { note: `verification code 483920 gửi qua SMS` },
      { note: `pin 483920 của người dùng` },
      { note: `token "${SECRET}" trong log` },
      { note: `token - ${SECRET} trong log` },
      { meta: { item: { note: `kèm token ${SECRET}` } } },
      { items: ['lành tính', { note: `password ${SECRET}` }] },
      { data: new Map<string, unknown>([['note', `token ${SECRET}`]]) },
      Object.assign(Object.create({ note: `token ${SECRET}` }), { px: 0 }),
    ];
    for (const payload of cases) expectBlocked(payload);
    expectBlocked({ note: 'verification code 483920 gửi qua SMS' }, '483920');

    const fn = Object.assign(() => null, { note: `token ${SECRET}` });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(SECRET);

    // Strip chỉ thay span giá trị, giữ văn xuôi + []/0/null/false.
    expect(
      stripPayload({
        note: `trước token ${SECRET} sau limit=100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước token null sau limit=100',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(stripPayload({ note: `token ${SECRET}` }, ['note'])).toEqual({
      note: 'token null',
    });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: `token ${SECRET}` },
      }).success,
    ).toBe(false);
  });

  it('tên code nhiều từ ở khóa object/JSON/container bị chặn mọi cửa', () => {
    const names = [
      'recoveryCode', 'recoveryCodes', 'backupCode', 'verificationCode',
      'securityCode', 'resetCode', 'activationCode', 'pairingCode',
      'oneTimeCode', 'confirmationCode', 'authenticationCode',
      'accessCode', 'passcode', 'userPasscode', 'seedPhrase',
      'recoveryPhrase', 'mnemonic', 'maKhoiPhuc', 'maDuPhong',
      'maXacMinh', 'maKichHoat', 'recovery_code', 'RecoveryCode',
    ];
    for (const name of names) {
      expectBlocked({ [name]: SECRET });
      expectBlocked({ meta: { [name]: SECRET } });
      expectBlocked({ data: JSON.stringify({ [name]: SECRET }) });
      expectBlocked({ data: `${name}: ${SECRET}\npx: 0\n` });
      expectBlocked({ data: `${name}=${SECRET}&px=0` });
    }
    // Giá trị null/rỗng của tên mới là vắng mặt: guard không
    // chặn, strip loại khóa credential như khóa cũ, giữ px.
    for (const name of names) {
      expect(hasNonNullSecretField({ [name]: null, px: 0 })).toBe(false);
      expect(stripPayload({ [name]: null, px: 0 })).toEqual({ px: 0 });
    }
    // Chuỗi rỗng dưới tên credential là non-null như khóa cũ.
    expect(hasNonNullSecretField({ recoveryCode: '', px: 0 })).toBe(true);
    expect(
      stripPayload({ recoveryCode: '', px: 0, flag: false, empty: [] }),
    ).toEqual({ px: 0, flag: false, empty: [] });
    // []/0/false dưới tên credential vẫn non-null như khóa cũ.
    expectBlocked({ recoveryCode: 0 }, 'recoveryCode');
    expectBlocked({ passcode: false }, 'passcode');
    expectBlocked({ verificationCode: [] }, 'verificationCode');
  });

  it('-p ngữ cảnh mysql/docker login và token path URL bị chặn', () => {
    const cases: unknown[] = [
      { note: `mysql -u root -p${SECRET} his_db` },
      { note: `mysqldump -u root -p ${SECRET} his_db` },
      { note: `mariadb --user=root -p${SECRET}` },
      { note: `docker login registry.example.vn -u admin -p ${SECRET}` },
      { note: `mở https://his.example.vn/reset/${SECRET} để đặt lại` },
      { note: `https://his.example.vn/auth/token/${SECRET}/confirm` },
      { note: `https://his.example.vn/verify/483920 hết hạn` },
      { note: `https://his.example.vn/activation/${SECRET}` },
      { data: `{"note":"https://his.example.vn/reset/${SECRET}"}` },
      { data: b64(`token ${SECRET}`) },
      { data: b64(JSON.stringify({ recoveryCode: SECRET })) },
      { data: `{'note':'password ${SECRET}'}` },
      { data: `note=token%20${SECRET}&px=0` },
      { data: `<note>token ${SECRET}</note>` },
    ];
    for (const payload of cases) expectBlocked(payload);
    expectBlocked({ note: 'https://his.example.vn/verify/483920' }, '483920');
    expect(
      stripPayload({
        note: `https://his.example.vn/reset/${SECRET}?px=0`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'https://his.example.vn/reset/null?px=0',
      empty: [], nothing: null, px: 0, flag: false,
    });
  });

  it('mô tả/status/metadata/cổng/path lành tính không chặn oan', () => {
    const benignCases: unknown[] = [
      { note: 'token expired, please login again', px: 0 },
      { note: 'token length 36 characters in the format', flag: false },
      { note: 'password policy requires 12 characters', px: 0 },
      { note: 'password must be changed every 90 days' },
      { note: 'password reset requested for user01' },
      { note: 'session timeout 30 minutes configured' },
      { note: 'session cookie attributes are documented' },
      { note: 'api key management screen for administrators' },
      { note: 'recovery code là gì và dùng khi nào' },
      { note: 'verification code sent to the user email' },
      { note: 'mật khẩu đã hết hạn, vui lòng đổi mới' },
      { note: 'mật khẩu không đúng, thử lại sau' },
      { note: 'mã khôi phục được gửi qua email' },
      { note: 'token của người dùng đã hết hạn' },
      { note: 'ssh admin@his.example.vn -p 2222' },
      { note: 'psql -h db.example.vn -p 5432 -U his' },
      { note: 'mysql -u root -p his_db' },
      { note: 'mysql -u root -P 3306 his_db' },
      { note: 'docker login registry.example.vn -u admin -p $REGISTRY_PASSWORD' },
      { note: 'mở https://his.example.vn/auth/login để đăng nhập' },
      { note: 'https://his.example.vn/reset/password hướng dẫn' },
      { note: 'https://his.example.vn/verify/email thành công' },
      { note: 'https://his.example.vn/patients/3fa85f64-5717-4562-b3fc-2c963f66afa6 px=0' },
      { note: 'https://his.example.vn/token/refresh mỗi 30 phút' },
      {
        recoveryCodeLength: 10,
        verificationCodeType: 'sms',
        passcodePolicy: 'numeric',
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

  it('Proxy giấu recoveryCode fail-closed; GetAppToken + limit=100 giữ nguyên', () => {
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

    const hidden = hide({ recoveryCode: SECRET, px: 0 }, ['px']);
    expect(hasNonNullSecretField({ meta: hidden })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(SECRET);

    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: `token ${SECRET}` },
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
          i === 99 ? { ...r, recoveryCode: SECRET } : r,
        ),
      }),
    ).toThrow();

    const grid = normalizeGrid(
      {
        rows: [{ Id: 'l1', Description: `Đăng nhập token ${SECRET}` }],
        total: 1, page: 1, records: 1,
      },
      normalizeSysLog,
    );
    expect(grid.rows[0]?.description).not.toContain(SECRET);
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { recoveryCode: SECRET } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
