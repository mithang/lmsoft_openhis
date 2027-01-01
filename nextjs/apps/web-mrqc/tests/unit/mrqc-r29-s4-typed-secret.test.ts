import { describe, expect, it } from 'vitest';
import { AppTokenSchema } from '@/lib/manage-api';
import { QcItemSchema } from '@/lib/mrqc-api';
import {
  hasNonNullSecretField,
  stripPayload,
} from '@/lib/strip-payload';
import { SysUserPageDataSchema } from '@/lib/users';

/**
 * mrqc vòng 29 S4 — residual vòng 28: họ typed container mà tên
 * credential và giá trị tách rời theo vị trí — bảng cột–hàng dạng
 * object (headers/columns/fields + rows/data/values, schema.fields
 * + data, DataTable Columns/Rows, Sheets values hàng tiêu đề, cặp
 * song song keys/values) và plist tổng quát (<key>token</key>
 * <string>...</string> ngoài dict JWK vòng 28) từng qua guard/
 * strip/schema nguyên vẹn vì không khóa object nào mang tên
 * credential. Nay nhận diện theo bố cục cột (chỉ số cột credential
 * ánh xạ sang ô hàng) và cặp key/value của plist rồi fail-closed;
 * cột metadata pinLength/tokenLength, ô null, bảng lành tính
 * xm/px, plist lành tính, GUID/mã định danh, []/0/null/false,
 * GetAppToken Token JWT, lưới người dùng limit=100 và nhật ký
 * lành tính giữ nguyên, không chặn oan như vòng 21-23. Residual:
 * k8s Secret kind/stringData và khóa ngắn pass/auth/derivedKey
 * vẫn là họ riêng chưa đóng.
 */
const SECRET = 'SECRETVAL';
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

describe('mrqc r29 s4 — columnar headers/rows + plist tổng quát', () => {
  it('bảng cột–hàng object mọi bố cục bị chặn/strip đúng ô credential', () => {
    const cases: unknown[] = [
      { headers: ['xm', 'token'], rows: [['Nguyễn Văn A', SECRET]] },
      { columns: ['xm', 'apiKey'], data: [['A', SECRET]] },
      { columnNames: ['token'], values: [[SECRET]] },
      { fields: [{ name: 'token' }, { name: 'xm' }], rows: [[SECRET, 'A']] },
      {
        schema: { fields: [{ name: 'token', type: 'string' }, { name: 'xm' }] },
        data: [[SECRET, 'A']],
      },
      // .NET DataTable: Columns ColumnName + Rows mảng.
      { Columns: [{ ColumnName: 'xm' }, { ColumnName: 'matKhau' }], Rows: [['A', SECRET]] },
      // Hàng object theo chỉ số + Map headers/rows.
      { headers: ['xm', 'otp'], rows: [{ 0: 'A', 1: SECRET }] },
      {
        data: new Map<string, unknown>([
          ['headers', ['xm', 'token']],
          ['rows', [['A', SECRET]]],
        ]),
      },
      // Cặp song song keys/values và hàng phẳng aligned với columns.
      { keys: ['xm', 'token'], values: ['A', SECRET] },
      { columns: ['token', 'xm'], data: [SECRET, 'A'] },
      // Sheets/header-first: hàng đầu là tiêu đề trong values.
      { range: 'A1:B2', values: [['xm', 'token'], ['A', SECRET]] },
      { values: [['xm', 'apiKey'], ['A', SECRET]] },
      // Tên cột biến thể: hoa/gạch dưới/đường dẫn/phi-Anh/exact ngắn.
      { headers: ['XM', 'Access_Token'], rows: [['A', SECRET]] },
      { headers: ['xm', 'auth/token'], rows: [['A', SECRET]] },
      { headers: ['xm', '密码'], rows: [['A', SECRET]] },
      { headers: ['xm', 'pin'], rows: [['A', SECRET]] },
      // Lồng sâu trong payload nghiệp vụ + nhiều hàng, một ô bí mật.
      {
        rows: [{ xm: 'A', px: 0 }],
        meta: { grid: { headers: ['xm', 'token'], rows: [['A', null], ['B', SECRET]] } },
      },
    ];
    for (const payload of cases) expectBlocked(payload);

    // Strip chỉ null ô cột credential, giữ tiêu đề + ô lành tính
    // kể cả []/0/null/false; preserve không cứu được ô bí mật.
    expect(
      stripPayload({
        headers: ['xm', 'token', 'px'],
        rows: [['A', SECRET, 0], ['B', null, false]],
        empty: [], nothing: null,
      }),
    ).toEqual({
      headers: ['xm', 'token', 'px'],
      rows: [['A', null, 0], ['B', null, false]],
      empty: [], nothing: null,
    });
    expect(
      stripPayload({ headers: ['token'], rows: [[SECRET]] }, ['rows']),
    ).toEqual({ headers: ['token'], rows: [[null]] });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A',
        data: { headers: ['token'], rows: [[SECRET]] },
      }).success,
    ).toBe(false);

    // Ô credential 0/false/[] vẫn fail-closed như khóa credential;
    // ô null là lành tính giữ nguyên.
    for (const value of [[], 0, false]) {
      expect(
        hasNonNullSecretField({ headers: ['token'], rows: [[value]] }),
      ).toBe(true);
    }
    expectBenign({ headers: ['xm', 'token'], rows: [['A', null]] });
  });

  it('columnar trong chuỗi JSON/trùng khóa/loose/base64/YAML flow bị chặn', () => {
    const cases: unknown[] = [
      { data: JSON.stringify({ headers: ['xm', 'token'], rows: [['A', SECRET]] }) },
      // Khóa trùng che tiêu đề: bản parse chỉ còn headers lành tính.
      { data: `{"headers":["token"],"headers":["xm"],"rows":[["${SECRET}"]]}` },
      { data: `{'headers':['token'],'rows':[['${SECRET}']]}` },
      { data: b64(JSON.stringify({ columns: ['token'], data: [[SECRET]] })) },
      // YAML flow headers/rows.
      { data: `headers: [xm, token]\nrows:\n  - [A, ${SECRET}]\n  - [B, null]` },
      { data: `columns: [token, xm]\ndata: [[${SECRET}, A]]` },
      // YAML block headers + TOML headers/rows.
      { data: `headers:\n  - xm\n  - token\nrows:\n  - [A, ${SECRET}]` },
      { data: `headers = ["xm", "token"]\nrows = [["A", "${SECRET}"]]` },
      // XML headers/header + rows/row/cell.
      {
        data:
          '<table><headers><header>xm</header><header>token</header></headers>' +
          `<rows><row><cell>A</cell><cell>${SECRET}</cell></row></rows></table>`,
      },
    ];
    for (const payload of cases) expectBlocked(payload);

    expect(
      stripPayload({ data: `headers: [xm, token]\nrows:\n  - [A, ${SECRET}]` }).data,
    ).toBe('headers: [xm, token]\nrows:\n  - [A, null]');

    const benignCases: unknown[] = [
      { data: JSON.stringify({ headers: ['xm', 'px'], rows: [['A', 0]] }) },
      { data: 'headers: [xm, px]\nrows:\n  - [Nguyễn Văn A, 0]' },
      // Nhật ký nhắc headers/token trong văn xuôi không bị chặn oan.
      { data: '2027-01-01T08:00:00 INFO GetAppToken headers ok token=null px=0' },
    ];
    for (const payload of benignCases) expectBenign(payload);
  });

  it('plist tổng quát key/value credential bị chặn/strip, plist lành tính giữ nguyên', () => {
    const cases: unknown[] = [
      { data: `<plist version="1.0"><dict><key>token</key><string>${SECRET}</string></dict></plist>` },
      { data: `<plist><dict><key>apiKey</key><data>${b64(SECRET)}</data></dict></plist>` },
      { data: `<plist><dict><key>meta</key><dict><key>otp</key><string>${SECRET}</string></dict></dict></plist>` },
      { data: `<plist><array><dict><key>matKhau</key><string>${SECRET}</string></dict></array></plist>` },
      // Trùng khóa: bí mật trước, rỗng sau vẫn bị bắt trên văn bản gốc.
      { data: `<plist><dict><key>token</key><string>${SECRET}</string><key>token</key><string></string></dict></plist>` },
      // Giá trị typed array/dict/true/integer dưới khóa credential.
      { data: `<plist><dict><key>token</key><array><string>${SECRET}</string></array></dict></plist>` },
      { data: `<plist><dict><key>token</key><dict><key>xm</key><string>${SECRET}</string></dict></dict></plist>` },
      { data: `<plist><dict><key>password</key><true/></dict></plist>` },
      { data: `<plist><dict><key>pin</key><integer>123456</integer></dict></plist>` },
      // Tên khóa entity/phi-Anh trong plist.
      { data: `<plist><dict><key>&#116;oken</key><string>${SECRET}</string></dict></plist>` },
      { data: `<plist><dict><key>密码</key><string>${SECRET}</string></dict></plist>` },
      // Plist lồng trong JSON/base64.
      { data: JSON.stringify({ plist: `<plist><dict><key>token</key><string>${SECRET}</string></dict></plist>` }) },
      { data: b64(`<plist><dict><key>token</key><string>${SECRET}</string></dict></plist>`) },
      // Plist typed object/song song: key là tên, string là giá trị.
      { data: { key: 'token', string: SECRET } },
      { data: { key: ['xm', 'token'], string: ['A', SECRET] } },
      // Binary plist (bplist00) qua base64/hex/byte TypedArray.
      {
        data:
          'YnBsaXN0MDDSAQIDBFV0b2tlblJ4bVlTRUNSRVRWQUxRQQgNExYgAAAAAAAAAQEAAAAAAAAABQAAAAAAAAAAAAAAAAAAACI=',
      },
      {
        data: Buffer.from(
          'YnBsaXN0MDDSAQIDBFV0b2tlblJ4bVlTRUNSRVRWQUxRQQgNExYgAAAAAAAAAQEAAAAAAAAABQAAAAAAAAAAAAAAAAAAACI=',
          'base64',
        ).toString('hex'),
      },
      {
        data: new Uint8Array(
          Buffer.from(
            'YnBsaXN0MDDSAQIDBFV0b2tlblJ4bVlTRUNSRVRWQUxRQQgNExYgAAAAAAAAAQEAAAAAAAAABQAAAAAAAAAAAAAAAAAAACI=',
            'base64',
          ),
        ),
      },
    ];
    for (const payload of cases) expectBlocked(payload);

    expect(
      stripPayload({
        data: `<plist><dict><key>xm</key><string>A</string><key>token</key><string>${SECRET}</string><key>px</key><integer>0</integer></dict></plist>`,
      }).data,
    ).toBe(
      '<plist><dict><key>xm</key><string>A</string><key>token</key><string>null</string><key>px</key><integer>0</integer></dict></plist>',
    );

    const benignCases: unknown[] = [
      {
        data:
          '<plist version="1.0"><dict>' +
          '<key>xm</key><string>Nguyễn Văn A</string>' +
          '<key>px</key><integer>0</integer>' +
          '<key>flag</key><false/>' +
          '<key>empty</key><array/>' +
          '<key>d</key><date>2027-01-01T00:00:00Z</date>' +
          '</dict></plist>',
      },
      // Metadata độ dài/trạng thái + giá trị null/rỗng giữ nguyên.
      { data: '<plist><dict><key>pinLength</key><integer>6</integer><key>tokenLength</key><integer>32</integer></dict></plist>' },
      { data: '<plist><dict><key>token</key><string>null</string><key>px</key><integer>0</integer></dict></plist>' },
      { data: '<plist><dict><key>密码长度</key><integer>12</integer><key>姓名</key><string>Nguyễn Văn A</string></dict></plist>' },
      // Binary plist lành tính + token null giữ nguyên.
      {
        data:
          'YnBsaXN0MDDVAQIDBAUGBwgJClVlbXB0eVRmbGFnV25vdGhpbmdScHhSeG2gCAAQAFxOZ3V5ZW4gVmFuIEEIExkeJiksLS4vMQAAAAAAAAEBAAAAAAAAAAsAAAAAAAAAAAAAAAAAAAA+',
      },
      {
        data:
          'YnBsaXN0MDDSAQIDBFJweFV0b2tlbhAAAAgNEBYYAAAAAAAAAQEAAAAAAAAABQAAAAAAAAAAAAAAAAAAABk=',
      },
      { data: { key: 'xm', string: 'Nguyễn Văn A' } },
    ];
    for (const payload of benignCases) expectBenign(payload);
  });

  it('Proxy giấu rows/headers fail-closed; dữ liệu lành tính + limit=100 giữ nguyên', () => {
    const hiddenRows = new Proxy(
      { headers: ['xm', 'token'], rows: [['A', SECRET]] },
      {
        ownKeys: () => ['headers'],
        getOwnPropertyDescriptor: (target, prop) =>
          prop === 'headers'
            ? { enumerable: true, configurable: true, value: target.headers }
            : undefined,
      },
    );
    expect(hasNonNullSecretField({ meta: hiddenRows })).toBe(true);
    expect(JSON.stringify(stripPayload({ meta: hiddenRows }))).not.toContain(SECRET);

    const hiddenHeaders = new Proxy(
      { headers: ['xm', 'token'], rows: [['A', SECRET]] },
      {
        ownKeys: () => ['rows'],
        getOwnPropertyDescriptor: (target, prop) =>
          prop === 'rows'
            ? { enumerable: true, configurable: true, value: target.rows }
            : undefined,
      },
    );
    expect(hasNonNullSecretField({ meta: hiddenHeaders })).toBe(true);

    const benignCases: unknown[] = [
      // Bảng lành tính + cột metadata + GUID/mã định danh/số liệu.
      {
        headers: ['xm', 'px', 'pinLength', 'tokenLength', 'id'],
        rows: [
          ['Nguyễn Văn A', 0, 6, 32, '3fa85f64-5717-4562-b3fc-2c963f66afa6'],
          ['Trần Thị B', false, 6, 32, '0123456789abcdef0123456789abcdef'],
        ],
        empty: [], nothing: null,
      },
      { columns: ['khoa', 'soLuong'], data: [['Khoa nội', 100], ['Khoa ngoại', 0]] },
      { values: [['xm', 'px'], ['Nguyễn Văn A', 0], ['B', false]] },
      { keys: ['xm', 'px'], values: ['Nguyễn Văn A', 0] },
      // Object anh em headers/rows không ghép bố cục oan.
      {
        a: { headers: ['xm', 'token'] },
        b: { rows: [['A', '2027-01-01']], px: 0, flag: false, empty: [], nothing: null },
      },
      // JWK công khai + d/p/q nghiệp vụ vòng 28 giữ nguyên.
      { data: { kty: 'RSA', n: 'modulusvalue', e: 'AQAB', kid: 'rsa1', px: 0 } },
      { data: { d: '2027-01-01', p: 0, q: false, k: 'Khoa nội', empty: [], nothing: null } },
      // Nhật ký lành tính.
      {
        data: [
          { time: '2027-01-01T08:00:00', level: 'info', message: 'GetAppToken thành công', px: 0, flag: false, empty: [], nothing: null },
          { time: '2027-01-01T08:01:00', level: 'info', message: 'Khoa nội — Nguyễn Văn A', px: 0 },
        ],
      },
    ];
    for (const payload of benignCases) expectBenign(payload);

    // GetAppToken Token JWT hợp lệ không chặn oan (vòng 23),
    // columnar bí mật kèm theo vẫn fail-closed.
    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt,
        meta: { headers: ['token'], rows: [[SECRET]] },
      }).success,
    ).toBe(false);

    // Lưới người dùng limit=100 thật qua schema; một dòng chứa
    // columnar bí mật bị chặn (hai màn từng 502 không hồi quy).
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
            ? { ...r, meta: { headers: ['token'], rows: [[SECRET]] } }
            : r,
        ),
      }),
    ).toThrow();
  }, 30_000);
});
