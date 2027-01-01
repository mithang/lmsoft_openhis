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
 * mrqc vòng 36 S4 — residual vòng 33/35: cặp tên–giá trị trần
 * với dấu phân cách khác dấu bằng giữa văn xuôi/log/CLI
 * (token: ..., X-Api-Key: ..., "token": "...", api key: ...,
 * mật khẩu: ..., token =>/->/| ..., --token/--api-key khoảng
 * trắng hoặc =, -Token, -Dtoken=, ENV TOKEN khoảng trắng,
 * curl -u user:pass, sshpass -p) và scheme trần ngoài Bearer
 * (Basic/Digest/NTLM/Negotiate, Bearer:/Basic: dấu hai chấm)
 * từng lọt nguyên vẹn qua guard/strip/schema vì scanner cặp
 * vòng 35 chỉ nhận dấu = và scanner header vòng 33 chỉ nhận
 * Authorization/Cookie/Bearer trần. Nay nhận diện tại chỗ rồi
 * fail-closed mọi cửa (guard/strip/schema, JSON trùng khóa/
 * base64/một-nháy, YAML/query/XML, Map/prototype/function,
 * Proxy giấu khóa token), strip thay đúng giá trị giữ văn
 * xuôi + tham số lành tính (limit=100) quanh. Mô tả/status
 * (token: expired/string/Bearer, password: policy, session:
 * không có/hết hạn, giờ/ngày, URL tài liệu không credential),
 * metadata tokenLength/tokenType, shipping/opinion, bảng
 * markdown hàng tiêu đề, CLI help --token <token>/$TOKEN và
 * --token thiếu giá trị, Basic/Digest authentication mô tả,
 * []/0/null/false ngoài cặp, GetAppToken Token JWT, lưới
 * người dùng limit=100 và nhật ký lành tính giữ nguyên.
 * Residual: cặp khoảng trắng tự do (token <giá trị> không kèm
 * cờ CLI/ENV), -p ngắn mơ hồ, token trong path URL, tên
 * credential nhiều từ ngoài danh sách (recovery code) và token
 * vendor tiền tố cố định (ghp_/AKIA/sk_live) là họ khác.
 */
const SECRET = 'SECRETVAL9x';
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');

function expectBlocked(payload: unknown) {
  expect(hasNonNullSecretField(payload), JSON.stringify(payload)).toBe(true);
  const out = stripPayload(payload);
  expect(JSON.stringify(out), JSON.stringify(payload)).not.toContain(SECRET);
  expect(hasNonNullSecretField(out)).toBe(false);
  return out;
}

function expectBenign(payload: unknown) {
  expect(hasNonNullSecretField(payload), JSON.stringify(payload)).toBe(false);
  expect(stripPayload(payload)).toEqual(payload);
}

describe('mrqc r36 s4 — cặp trần dấu phân cách khác = / scheme trần', () => {
  it('hai chấm/mũi tên/pipe/header/tên quote/nhiều từ bị chặn, strip đúng giá trị', () => {
    const cases: unknown[] = [
      { note: `ghi chú token: ${SECRET} xong` },
      { note: `token:${SECRET} gửi kèm` },
      { note: `token : "${SECRET}" gửi kèm` },
      { note: `token: '${SECRET}' gửi kèm` },
      { note: `2027-01-01T08:00:00 INFO session: ${SECRET} px=0` },
      { note: `matKhau: ${SECRET}, px=0` },
      { note: `otp: ${SECRET} hết hạn sau 5 phút` },
      { note: `csrf: ${SECRET} trong form` },
      { note: `p4ssword: ${SECRET} dạng leet` },
      { note: `%74oken: ${SECRET} dạng percent` },
      { note: `密码：${SECRET} trong cấu hình` },
      { note: `gửi kèm X-Api-Key: ${SECRET} qua gateway` },
      { note: `X-Auth-Token: ${SECRET} trong log` },
      { note: `Api-Key: ${SECRET} qua gateway` },
      { note: `cấu hình "token": "${SECRET}" xong` },
      { note: `cấu hình 'token' => '${SECRET}' xong` },
      { note: `:token => "${SECRET}"` },
      { note: 'trường `token`: ' + SECRET + ' trong payload' },
      { note: `api key: ${SECRET} của đối tác` },
      { note: `secret key: ${SECRET} của đối tác` },
      { note: `mật khẩu: ${SECRET} của người dùng` },
      { note: `khóa bí mật: ${SECRET} của hệ thống` },
      { note: `token => ${SECRET} trong hash` },
      { note: `token -> ${SECRET} trong log` },
      { note: `token → ${SECRET} trong log` },
      { note: `ghi chú token | ${SECRET} xong` },
      { note: `token|${SECRET}|px=0` },
      { meta: { item: { note: `token: ${SECRET}` } } },
      { items: ['lành tính', { note: `session: ${SECRET}` }] },
      {
        data: new Map<string, unknown>([['note', `token: ${SECRET}`]]),
      },
      Object.assign(Object.create({ note: `token: ${SECRET}` }), { px: 0 }),
    ];
    for (const payload of cases) expectBlocked(payload);

    const fn = Object.assign(() => null, { note: `token: ${SECRET}` });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(SECRET);

    // Strip chỉ thay giá trị, giữ văn xuôi + []/0/null/false
    // ngoài cặp; preserve không cứu được.
    expect(
      stripPayload({
        note: `trước token: ${SECRET} sau`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước token: null sau',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(stripPayload({ note: `token: ${SECRET}` }, ['note'])).toEqual({
      note: 'token: null',
    });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: `token: ${SECRET}` },
      }).success,
    ).toBe(false);

    // Giá trị 0/false/[] trình diện sau dấu hai chấm vẫn
    // fail-closed; OTP số thuần cũng vậy.
    expect(hasNonNullSecretField({ note: 'ghi chú token: 0 xong' })).toBe(true);
    expect(hasNonNullSecretField({ note: 'ghi chú token: false xong' })).toBe(true);
    expect(hasNonNullSecretField({ note: 'ghi chú token: [] xong' })).toBe(true);
    expect(hasNonNullSecretField({ note: 'otp: 123456 hết hạn' })).toBe(true);
  });

  it('cờ CLI/ENV/curl -u/sshpass và scheme trần bị chặn, strip đúng giá trị', () => {
    const basicValue = b64(`admin:${SECRET}`);
    const cases: unknown[] = [
      { note: `chạy --token ${SECRET} --limit 100` },
      { note: `chạy --token --api-key ${SECRET}` },
      { note: `session= password=${SECRET} px=0` },
      { note: `chạy --token=${SECRET} --limit 100` },
      { note: `chạy --api-key ${SECRET} xong` },
      { note: `chạy --password "${SECRET}" xong` },
      { note: `chạy -Token ${SECRET} xong` },
      { note: `java -Dtoken=${SECRET} -jar app.jar` },
      { note: `aws configure --secret-access-key ${SECRET}` },
      { note: `ENV TOKEN ${SECRET}` },
      { note: `FROM node\nENV api_key ${SECRET}\nRUN true` },
      { note: `setx TOKEN ${SECRET}` },
      { note: `curl -u admin:${SECRET} https://api.example.vn/x` },
      { note: `curl --user admin:${SECRET} https://api.example.vn/x` },
      { note: `curl --user=admin:${SECRET} https://api.example.vn/x` },
      { note: `sshpass -p ${SECRET} ssh admin@his.example.vn` },
      { note: `Bearer: ${SECRET} gửi kèm` },
      { note: `Basic: ${SECRET} gửi kèm` },
      { note: `gửi kèm Basic ${basicValue} để đăng nhập` },
      { note: `NTLM ${SECRET} trong log` },
      { note: `Negotiate ${SECRET} trong log` },
      {
        note:
          'Digest username="u1", realm="his", nonce="n1", ' +
          `uri="/x", response="${SECRET}"`,
      },
    ];
    for (const payload of cases) expectBlocked(payload);
    expect(
      JSON.stringify(stripPayload({ note: `Basic ${basicValue} xong` })),
    ).not.toContain(basicValue);

    expect(
      stripPayload({
        note: `chạy --token ${SECRET} --limit 100`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'chạy --token null --limit 100',
      empty: [], nothing: null, px: 0, flag: false,
    });
  });

  it('chuỗi JSON/trùng khóa/base64/YAML/query/XML bị chặn, lành tính giữ nguyên', () => {
    const prose = `ghi chú token: ${SECRET} xong`;
    const cli = `chạy --token ${SECRET} --limit 100`;
    const cases: unknown[] = [
      { data: JSON.stringify({ note: prose }) },
      { data: `{"note":"token: ${SECRET}","note":"lành tính"}` },
      { data: `{"note":"--token ${SECRET}","note":"lành tính"}` },
      { data: b64(JSON.stringify({ note: prose })) },
      { data: b64(prose) },
      { data: `{'note':'token: ${SECRET}'}` },
      { data: `note: token: ${SECRET}\npx: 0\n` },
      { data: `note=${encodeURIComponent(prose)}&px=0` },
      { data: `note=${encodeURIComponent(cli)}&px=0` },
      { data: `<note>token: ${SECRET}</note>` },
      { data: `<note>X-Api-Key: ${SECRET}</note>` },
    ];
    for (const payload of cases) expectBlocked(payload);

    const benignCases: unknown[] = [
      // Mô tả/status/vắng mặt sau dấu hai chấm không phải giá trị.
      { note: 'ghi chú token: expired, session: missing px=0', flag: false },
      { note: 'token: Bearer được gửi qua header Authorization', px: 0 },
      { note: 'kiểu token: string trong schema', empty: [] },
      { note: 'password: policy yêu cầu 12 ký tự' },
      { note: 'token: required khi gọi API' },
      { note: 'ghi chú: authorization: —, session: không có' },
      { note: 'session: hết hạn, token: chưa cấp, mật khẩu: sai' },
      { note: 'token: null session: password: *** xong', nothing: null },
      { note: 'token: <token> trong tài liệu' },
      { note: 'api key: $API_KEY trong tài liệu' },
      { note: 'token: [redacted] trong nhật ký' },
      // Giờ/ngày/URL tài liệu không credential sau dấu hai chấm.
      { note: 'session: 08:00 bắt đầu' },
      { note: 'token: 2027-01-01 hết hạn' },
      { note: 'token: https://his.example.vn/docs/token là tài liệu' },
      // Metadata + tên lành tính chứa mảnh credential.
      { note: 'px: 0 tokenLength: 16 pinLength: 6 tokenType: Bearer' },
      { note: 'passwordPolicy: strict shipping: fast opinion: ok' },
      { note: 'limit: 100 code: K01 key: px auth: ok', empty: [] },
      // Bảng markdown hàng tiêu đề + hàng dữ liệu lành tính.
      { note: '| token | name | px |\n| --- | --- | --- |\n| null | A | 0 |' },
      // CLI help/thiếu giá trị/placeholder không phải giá trị.
      { note: 'dùng --token <token> hoặc --api-key $API_KEY để gọi' },
      { note: 'chạy --token --limit 100 để xem trợ giúp' },
      { note: 'curl -u admin https://api.example.vn/x' },
      { note: 'curl -u admin: https://api.example.vn/x' },
      { note: 'curl -u admin:$PASSWORD https://api.example.vn/x' },
      // Mô tả scheme trần không phải giá trị.
      { note: 'Basic authentication là cơ chế cũ, Digest authentication dùng MD5' },
      { note: 'Bearer token hết hạn thì đăng nhập lại', flag: false },
      { note: 'NTLM authentication trong mạng nội bộ' },
      // Nhật ký + GUID + []/0/null/false lành tính.
      { data: '2027-01-01T08:00:00 INFO GetAppToken thành công px=0 limit=100' },
      {
        data: [
          { time: '2027-01-01T08:00:00', level: 'info', message: 'GetAppToken thành công', px: 0, flag: false, empty: [], nothing: null },
          { time: '2027-01-01T08:01:00', level: 'info', message: 'Khoa nội — Nguyễn Văn A', px: 0 },
        ],
      },
      {
        id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        empty: [], nothing: null, px: 0, flag: false,
      },
    ];
    for (const payload of benignCases) expectBenign(payload);
  });

  it('Proxy giấu khóa token fail-closed; GetAppToken + limit=100 giữ nguyên', () => {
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

    const hidden = hide({ token: `token: ${SECRET}`, px: 0 }, ['px']);
    expect(hasNonNullSecretField({ meta: hidden })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(SECRET);

    // GetAppToken Token JWT hợp lệ không chặn oan (vòng 23),
    // cặp dấu hai chấm/CLI kèm theo vẫn fail-closed.
    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    for (const note of [`token: ${SECRET}`, `--token ${SECRET}`]) {
      expect(
        AppTokenSchema.safeParse({
          Token: fakeJwt,
          meta: { note },
        }).success,
      ).toBe(false);
    }

    // Lưới người dùng limit=100 thật qua schema; một dòng chứa
    // cặp dấu hai chấm bị chặn (hai màn từng 502 không hồi quy).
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
          i === 99 ? { ...r, meta: { note: `token: ${SECRET}` } } : r,
        ),
      }),
    ).toThrow();

    // Lưới nhật ký: Description chứa cặp dấu hai chấm/CLI được
    // che rồi qua như hợp đồng r6/r22, không chặn oan cả lưới;
    // bí mật ở field khác vẫn ném lỗi fail-closed.
    for (const description of [
      `Đăng nhập thành công token: ${SECRET}`,
      `Chạy --token ${SECRET} --limit 100`,
      `Gửi kèm X-Api-Key: ${SECRET}`,
    ]) {
      const grid = normalizeGrid(
        {
          rows: [{ Id: 'l1', Description: description }],
          total: 1, page: 1, records: 1,
        },
        normalizeSysLog,
      );
      expect(grid.rows[0]?.description).not.toContain(SECRET);
    }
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: `token: ${SECRET}` } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
