import { describe, expect, it } from 'vitest';
import { AppTokenSchema } from '@/lib/manage-api';
import { QcItemSchema } from '@/lib/mrqc-api';
import {
  hasNonNullSecretField,
  stripPayload,
} from '@/lib/strip-payload';
import { SysUserPageDataSchema } from '@/lib/users';

/**
 * mrqc vòng 33 S4 — họ header Authorization/Cookie nhúng trong
 * chuỗi tự do: khối header nhiều dòng (vòng 21/24/25) đã đóng
 * nhưng cùng header nằm giữa văn xuôi/log/curl/backtick
 * ("gọi API với Authorization: Bearer <giá trị> là được",
 * curl -H "...", Cookie: session=...; Path=/) lọt nguyên vẹn
 * qua guard/strip/schema vì scanner cấu trúc đòi parse trọn
 * chuỗi/khối. Nay nhận diện header nhúng tại chỗ rồi fail-closed
 * mọi cửa (guard/strip/schema, JSON trùng khóa/base64/một-nháy,
 * YAML/query/XML, Map/prototype/function, Proxy giấu khóa
 * authorization). Authorization: null/—, Bearer token/
 * authentication (mô tả scheme), placeholder <token>/$TOKEN,
 * Set-Cookie chỉ thuộc tính, cookie giá trị null/rỗng,
 * []/0/null/false ngoài header, GetAppToken Token JWT, lưới
 * người dùng limit=100 và nhật ký lành tính giữ nguyên.
 * Residual: cặp tên=giá trị trần giữa văn xuôi (session=... không
 * kèm tên header), khóa riêng PGP/truncated PEM và URL query
 * trong văn xuôi là họ khác, chưa đóng ở vòng này.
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

describe('mrqc r33 s4 — Authorization/Cookie nhúng trong chuỗi tự do', () => {
  it('văn xuôi/curl/backtick/Map/prototype/function bị chặn, strip đúng giá trị', () => {
    const cases: unknown[] = [
      { note: `gọi API với Authorization: Bearer ${SECRET} là được` },
      { note: `dùng Authorization: Basic ${SECRET} để đăng nhập` },
      { note: `Proxy-Authorization: Bearer ${SECRET} qua proxy` },
      { note: `authorization:\tbearer   ${SECRET}` },
      { note: `Authorization=Bearer ${SECRET}` },
      { note: `Authorization Bearer ${SECRET}` },
      { note: `2027-01-01 INFO Bearer ${SECRET} accepted px=0` },
      { note: `curl -H "Authorization: Bearer ${SECRET}" https://api.example.vn/x` },
      { note: "curl -H 'Authorization: Basic " + SECRET + "' https://api.example.vn" },
      { note: 'header `Authorization: Bearer ' + SECRET + '`' },
      { note: `(Authorization: Bearer ${SECRET})` },
      { note: `ghi chú Authorization: Bearer ${SECRET}.` },
      { note: `Authorization: Token ${SECRET} gửi kèm` },
      { note: `Authorization: ${SECRET} gửi kèm` },
      {
        note:
          'Authorization: Digest username="u1", realm="his", ' +
          `nonce="n1", uri="/x", response="${SECRET}"`,
      },
      {
        note:
          'Authorization: AWS4-HMAC-SHA256 Credential=AKIAEXAMPLE/20270101, ' +
          `SignedHeaders=host, Signature=${SECRET}`,
      },
      { note: `gửi kèm Cookie: session=${SECRET}; Path=/` },
      { note: `Set-Cookie: ohis_session=${SECRET}; Path=/; HttpOnly; Max-Age=1800` },
      { note: `Cookie: theme=dark; session=${SECRET}` },
      { meta: { item: { note: `Authorization: Bearer ${SECRET}` } } },
      { items: ['lành tính', { note: `Cookie: sid=${SECRET}` }] },
      {
        data: new Map<string, unknown>([
          ['note', `Authorization: Bearer ${SECRET}`],
        ]),
      },
      Object.assign(Object.create({ note: `Authorization: Bearer ${SECRET}` }), {
        px: 0,
      }),
    ];
    for (const payload of cases) expectBlocked(payload);

    const fn = Object.assign(() => null, {
      note: `Authorization: Bearer ${SECRET}`,
    });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(SECRET);

    // Strip chỉ thay giá trị credential, giữ văn xuôi +
    // []/0/null/false ngoài header; preserve không cứu được.
    expect(
      stripPayload({
        note: `gọi với Authorization: Bearer ${SECRET} xong`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'gọi với Authorization: Bearer null xong',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      stripPayload({ note: `Cookie: session=${SECRET}; Path=/` }, ['note']),
    ).toEqual({ note: 'Cookie: session=null; Path=/' });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A',
        data: { note: `Authorization: Bearer ${SECRET}` },
      }).success,
    ).toBe(false);

    // Giá trị 0/false trình diện trong header vẫn fail-closed.
    expect(hasNonNullSecretField({ note: 'Authorization: Bearer 0' })).toBe(true);
    expect(hasNonNullSecretField({ note: 'Cookie: session=false; Path=/' })).toBe(true);
    expect(hasNonNullSecretField({ note: 'Cookie: session=[]; Path=/' })).toBe(true);
  });

  it('chuỗi JSON/trùng khóa/base64/YAML/query/XML bị chặn, lành tính giữ nguyên', () => {
    const prose = `gọi với Authorization: Bearer ${SECRET} xong`;
    const cases: unknown[] = [
      { data: JSON.stringify({ note: prose }) },
      {
        data:
          `{"note":"Authorization: Bearer ${SECRET}",` +
          '"note":"lành tính"}',
      },
      { data: b64(JSON.stringify({ note: prose })) },
      { data: `{'note':'Authorization: Bearer ${SECRET}'}` },
      { data: `note: gọi với Authorization: Bearer ${SECRET}\npx: 0\n` },
      { data: `note=${encodeURIComponent(prose)}&px=0` },
      { data: `<note>Authorization: Bearer ${SECRET}</note>` },
      { data: `<note>Cookie: session=${SECRET}; Path=/</note>` },
    ];
    for (const payload of cases) expectBlocked(payload);

    const benignCases: unknown[] = [
      // Mô tả scheme / vắng mặt / placeholder không phải giá trị.
      { note: 'Authorization: Bearer token được gửi qua header', px: 0 },
      { note: 'Authorization: Basic authentication là cơ chế cũ' },
      { note: 'Authorization: null\nContent-Type: application/json' },
      { note: 'ghi chú: authorization: —, session: không có' },
      { note: 'Authorization: Bearer <token> trong tài liệu' },
      { note: 'Authorization: Bearer $TOKEN trong script mẫu' },
      { note: 'Bearer token hết hạn thì đăng nhập lại', flag: false },
      { note: 'cookie: không có, authorization header missing' },
      { note: 'Set-Cookie: Path=/; HttpOnly; Max-Age=1800; SameSite=Lax' },
      { note: 'Cookie: session=null; Path=/' },
      { note: 'Cookie: session=; Path=/' },
      // Nhật ký + GUID + []/0/null/false lành tính.
      { data: '2027-01-01T08:00:00 INFO authorization ok, password policy ok px=0' },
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

  it('Proxy giấu khóa authorization fail-closed; GetAppToken + limit=100 giữ nguyên', () => {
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

    const hidden = hide(
      { authorization: `Bearer ${SECRET}`, px: 0 },
      ['px'],
    );
    expect(hasNonNullSecretField({ meta: hidden })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(SECRET);

    // GetAppToken Token JWT hợp lệ không chặn oan (vòng 23),
    // header nhúng kèm theo vẫn fail-closed.
    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { note: `Authorization: Bearer ${SECRET}` },
      }).success,
    ).toBe(false);

    // Lưới người dùng limit=100 thật qua schema; một dòng chứa
    // header nhúng bị chặn (hai màn từng 502 không hồi quy).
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
          i === 99
            ? { ...r, meta: { note: `Authorization: Bearer ${SECRET}` } }
            : r,
        ),
      }),
    ).toThrow();
  }, 30_000);
});
