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
 * mrqc vòng 35 S4 — residual vòng 33/34: cặp tên=giá trị trần
 * giữa văn xuôi (token=.../session=... không kèm tên header),
 * URL query/fragment credential nhúng trong văn xuôi/markdown/
 * log và PGP MESSAGE (armor mã hóa, kể cả cắt cụt thiếu END)
 * từng lọt nguyên vẹn qua guard/strip/schema vì scanner cấu
 * trúc đòi parse trọn chuỗi/khối và armor chỉ nhận PRIVATE KEY.
 * Nay nhận diện tại chỗ rồi fail-closed mọi cửa (guard/strip/
 * schema, JSON trùng khóa/base64/một-nháy, YAML/query/XML,
 * Map/prototype/function, Proxy giấu khóa token), strip thay
 * đúng giá trị/span armor giữ văn xuôi + tham số lành tính
 * (limit=100) quanh. Credential null/rỗng/placeholder
 * (<token>/$TOKEN/***) , metadata tokenLength/pinLength/
 * tokenType, shipping/opinion, URL không credential, PGP
 * PUBLIC KEY/SIGNED MESSAGE, marker PGP MESSAGE trần/thân
 * null/[]/0/false/placeholder, []/0/null/false ngoài cặp,
 * GetAppToken Token JWT, lưới người dùng limit=100 và nhật ký
 * lành tính giữ nguyên.
 */
const SECRET = 'SECRETVAL9x';
const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');
const pgpMessage = (body = SECRET) =>
  `-----BEGIN PGP MESSAGE-----\n\n${body}\n`;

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

describe('mrqc r35 s4 — cặp trần/URL query/PGP MESSAGE giữa văn xuôi', () => {
  it('cặp tên=giá trị trần trong văn xuôi/log/backtick bị chặn, strip đúng giá trị', () => {
    const cases: unknown[] = [
      { note: `ghi chú token=${SECRET} xong` },
      { note: `2027-01-01T08:00:00 INFO session=${SECRET} px=0` },
      { note: `dùng (apiKey=${SECRET}) để gọi` },
      { note: 'header `access_token=' + SECRET + '`' },
      { note: `curl -d "password=${SECRET}" https://api.example.vn/x` },
      { note: `token="${SECRET}" gửi kèm` },
      { note: `token='${SECRET}' gửi kèm` },
      { note: `client_secret=${SECRET}; px=0` },
      { note: `matKhau=${SECRET}, px=0` },
      { note: `otp=${SECRET} hết hạn sau 5 phút` },
      { note: `userPin=${SECRET} của người dùng` },
      { note: `csrf=${SECRET} trong form` },
      { note: `X-Api-Key=${SECRET} qua gateway` },
      { note: `authCode=${SECRET} từ SSO` },
      { note: `密码=${SECRET} trong cấu hình` },
      { note: `令牌=${SECRET} trong cấu hình` },
      { note: `p4ssword=${SECRET} dạng leet` },
      { note: `t0k3n=${SECRET} dạng leet` },
      { note: `token = ${SECRET} có khoảng trắng` },
      { note: `ghi chú token=${SECRET}.` },
      { note: `token=${SECRET}|px=0` },
      { note: `signature=${SECRET} của yêu cầu` },
      { note: `note="token=${SECRET}" lồng trong giá trị quote` },
      { note: `href="https://his.example.vn/x?token=${SECRET}"` },
      { meta: { item: { note: `token=${SECRET}` } } },
      { items: ['lành tính', { note: `session=${SECRET}` }] },
      {
        data: new Map<string, unknown>([['note', `token=${SECRET}`]]),
      },
      Object.assign(Object.create({ note: `token=${SECRET}` }), { px: 0 }),
    ];
    for (const payload of cases) expectBlocked(payload);

    const fn = Object.assign(() => null, { note: `token=${SECRET}` });
    expect(hasNonNullSecretField({ meta: fn })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: fn }))).not.toContain(SECRET);

    // Strip chỉ thay giá trị, giữ văn xuôi + []/0/null/false
    // ngoài cặp; preserve không cứu được.
    expect(
      stripPayload({
        note: `trước token=${SECRET} sau`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước token=null sau',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(stripPayload({ note: `token=${SECRET}` }, ['note'])).toEqual({
      note: 'token=null',
    });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: `token=${SECRET}` },
      }).success,
    ).toBe(false);

    // Giá trị 0/false/[] trình diện trong cặp vẫn fail-closed.
    expect(hasNonNullSecretField({ note: 'ghi chú token=0 xong' })).toBe(true);
    expect(hasNonNullSecretField({ note: 'ghi chú token=false xong' })).toBe(true);
    expect(hasNonNullSecretField({ note: 'ghi chú token=[] xong' })).toBe(true);
  });

  it('URL query/fragment credential giữa văn xuôi bị chặn, tham số lành tính giữ nguyên', () => {
    const cases: unknown[] = [
      {
        note:
          `xem https://his.example.vn/x?px=0&token=${SECRET}&limit=100 ` +
          'để kiểm tra',
      },
      {
        note: `[hồ sơ](https://his.example.vn/x?access_token=${SECRET})`,
      },
      { note: `gọi /api/x?api_key=${SECRET} trong log` },
      {
        note:
          `callback https://his.example.vn/cb#access_token=${SECRET}` +
          '&token_type=Bearer xong',
      },
      { note: `mở ?token=${SECRET} nhé` },
      { note: `xem https://his.example.vn/x?px=0&amp;token=${SECRET} xong` },
      { note: `xem https://his.example.vn/x?%74oken=${SECRET} xong` },
      {
        note:
          'tải https://files.example.vn/f?X-Amz-Signature=' +
          `${SECRET}&X-Amz-Expires=600 xong`,
      },
      { note: `tải https://files.example.vn/f?sig=${SECRET} xong` },
      { note: `xem //his.example.vn/x?session=${SECRET} xong` },
      {
        note: `xem "https://his.example.vn/x?refresh_token=${SECRET}" xong`,
      },
    ];
    for (const payload of cases) expectBlocked(payload);

    expect(
      stripPayload({
        note: `xem https://his.example.vn/x?token=${SECRET}&limit=100 xong`,
      }),
    ).toEqual({
      note: 'xem https://his.example.vn/x?token=null&limit=100 xong',
    });
  });

  it('PGP MESSAGE đầy đủ/cắt cụt/văn xuôi bị chặn, strip đúng span armor', () => {
    const cases: unknown[] = [
      { note: pgpMessage() },
      { note: `${pgpMessage()}=AbC1\n-----END PGP MESSAGE-----\n` },
      {
        note:
          '-----BEGIN PGP MESSAGE-----\n' +
          `Version: GnuPG v2\nComment: thu ma hoa\n\n${SECRET}\n=AbC1\n`,
      },
      { note: `-----begin pgp message-----\n${SECRET}` },
      { note: `-----BEGIN PGP MESSAGE-----\\n${SECRET}\\n` },
      { note: `thư mã hóa: -----BEGIN PGP MESSAGE----- ${SECRET} hết` },
      { note: 'ghi chú `-----BEGIN PGP MESSAGE-----\n' + SECRET + '`' },
      // END lệch nhãn không cứu được.
      { note: `${pgpMessage()}-----END PGP PRIVATE KEY BLOCK-----\n` },
      { meta: { item: { note: pgpMessage() } } },
      {
        data: new Map<string, unknown>([['note', pgpMessage()]]),
      },
    ];
    for (const payload of cases) expectBlocked(payload);

    expect(
      stripPayload({
        note: `trước\n${pgpMessage()}sau`,
        empty: [], nothing: null, px: 0, flag: false,
      }),
    ).toEqual({
      note: 'trước\nnull\nsau',
      empty: [], nothing: null, px: 0, flag: false,
    });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { note: pgpMessage() },
      }).success,
    ).toBe(false);
  });

  it('chuỗi JSON/trùng khóa/base64/YAML/query/XML bị chặn, lành tính giữ nguyên', () => {
    const prose = `ghi chú token=${SECRET} xong`;
    const url = `xem https://his.example.vn/x?token=${SECRET}&limit=100 xong`;
    const cases: unknown[] = [
      { data: JSON.stringify({ note: prose }) },
      { data: `{"note":"token=${SECRET}","note":"lành tính"}` },
      {
        data:
          `{"note":"token=\\"${SECRET}\\"","note":"lành tính"}`,
      },
      {
        data:
          `{"note":"https://his.example.vn/x?token=${SECRET}",` +
          '"note":"lành tính"}',
      },
      {
        data:
          `{"note":"-----BEGIN PGP MESSAGE-----\\n${SECRET}",` +
          '"note":"lành tính"}',
      },
      { data: b64(JSON.stringify({ note: prose })) },
      { data: b64(JSON.stringify({ note: url })) },
      { data: `{'note':'token=${SECRET}'}` },
      { data: `note: token=${SECRET}\npx: 0\n` },
      { data: `note=${encodeURIComponent(prose)}&px=0` },
      { data: `note=${encodeURIComponent(url)}&px=0` },
      { data: `<note>token=${SECRET}</note>` },
      { data: `<note>https://his.example.vn/x?token=${SECRET}</note>` },
      { data: `<note>-----BEGIN PGP MESSAGE-----\n${SECRET}</note>` },
    ];
    for (const payload of cases) expectBlocked(payload);

    const benignCases: unknown[] = [
      // Credential null/rỗng/placeholder không phải giá trị.
      { note: 'ghi chú token=null session= password=*** xong', px: 0 },
      { note: 'token=<token> trong tài liệu', flag: false },
      { note: 'token=$TOKEN trong script mẫu' },
      { note: 'token=${TOKEN} trong script mẫu' },
      { note: 'token={{token}} trong template' },
      { note: 'nhật ký token=expired session=missing px=0' },
      { note: 'token=[redacted] trong nhật ký' },
      { note: 'session=... trong nhật ký' },
      // Metadata + tên lành tính chứa mảnh credential.
      { note: 'px=0 tokenLength=16 pinLength=6 tokenType=Bearer' },
      { note: 'passwordPolicy=strict shipping=fast opinion=ok' },
      { note: 'limit=100 code=K01 key=px auth=ok', empty: [] },
      // Chuỗi base64 dài đệm == không phải cặp tên=giá trị.
      {
        data:
          'aBU6fhV4MXklZk6jqLIsM2GGkFliUhVuMUc6MQ1yPxUkf1YlMQ0kclsxdhtgdloy' +
          'Z05gKWwfPxUsfEMqelklMQ0sZlsubg==',
      },
      { note: 'token được gửi qua header, password policy ok' },
      // URL không credential / credential null / metadata.
      { note: 'xem https://his.example.vn/x?limit=100&px=0&code=K01 xong' },
      { note: 'xem https://his.example.vn/x?token=null&limit=100 xong' },
      { note: 'xem https://his.example.vn/x?tokenLength=16#section=1 xong' },
      // Armor công khai / thư ký công khai không phải bí mật.
      { note: '-----BEGIN PGP PUBLIC KEY BLOCK-----\n\nmQINBFakePublic9x\n' },
      {
        note:
          '-----BEGIN PGP SIGNED MESSAGE-----\nHash: SHA256\n\n' +
          'Nội dung công khai\n' +
          '-----BEGIN PGP SIGNATURE-----\n\niQEzBAABCgAdFiEEFake9x\n' +
          '-----END PGP SIGNATURE-----',
      },
      // Marker PGP MESSAGE trần / thân vắng mặt / placeholder.
      { note: '-----BEGIN PGP MESSAGE-----', px: 0 },
      { note: '-----BEGIN PGP MESSAGE-----\nnull\n', flag: false },
      { note: '-----BEGIN PGP MESSAGE-----\n[]\n' },
      { note: '-----BEGIN PGP MESSAGE-----\n0\n' },
      { note: '-----BEGIN PGP MESSAGE-----\nfalse\n' },
      { note: '-----BEGIN PGP MESSAGE-----\n<your-message-here>\n' },
      { note: '-----BEGIN PGP MESSAGE-----\nREDACTED\n' },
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

    const hidden = hide({ token: `token=${SECRET}`, px: 0 }, ['px']);
    expect(hasNonNullSecretField({ meta: hidden })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(SECRET);

    // GetAppToken Token JWT hợp lệ không chặn oan (vòng 23),
    // cặp trần/URL/PGP MESSAGE kèm theo vẫn fail-closed.
    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    for (const note of [
      `token=${SECRET}`,
      `https://his.example.vn/x?token=${SECRET}`,
      pgpMessage(),
    ]) {
      expect(
        AppTokenSchema.safeParse({
          Token: fakeJwt,
          meta: { note },
        }).success,
      ).toBe(false);
    }

    // Lưới người dùng limit=100 thật qua schema; một dòng chứa
    // cặp trần bị chặn (hai màn từng 502 không hồi quy).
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
          i === 99 ? { ...r, meta: { note: `token=${SECRET}` } } : r,
        ),
      }),
    ).toThrow();

    // Lưới nhật ký: Description chứa cặp trần/URL/PGP MESSAGE
    // được che rồi qua như hợp đồng r6/r22, không chặn oan cả
    // lưới; bí mật ở field khác vẫn ném lỗi fail-closed.
    for (const description of [
      `Đăng nhập thành công token=${SECRET}`,
      `Đăng nhập thành công session=${SECRET}`,
      `Xem https://his.example.vn/x?token=${SECRET}&limit=100`,
      pgpMessage(),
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
          rows: [{ Id: 'r1', Name: 'Vai trò', meta: { note: `token=${SECRET}` } }],
          total: 1, page: 1, records: 1,
        },
        normalizeRole,
      ),
    ).toThrow('không đúng định dạng');
  }, 30_000);
});
