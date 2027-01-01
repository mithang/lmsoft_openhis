import { describe, expect, it } from 'vitest';
import { QcItemSchema } from '@/lib/mrqc-api';
import { hasNonNullSecretField, stripPayload } from '@/lib/strip-payload';

/**
 * mrqc vòng 25 S4 — container cấu trúc dạng bảng/cột-hàng và giá
 * trị tiếp nối còn sót sau vòng 24: CSV/TSV/PSV/markdown table/
 * bảng HTML/SQL INSERT (cột credential ở hàng tiêu đề, bí mật ở
 * ô dữ liệu), multipart form-data (name credential, bí mật ở thân
 * part), SQL UPDATE/WHERE gán literal cho cột credential, YAML
 * giá trị ở dòng thụt lề sau khóa rỗng/block scalar |/> (strip
 * vòng 24 chỉ thay dấu |, thân bí mật còn nguyên), HTTP header
 * gấp dòng, dòng mapping tiền tố diff/quote/bullet, danh sách cặp
 * phân cách pipe và cặp khóa:giá trị cách nhau ;/,/khoảng trắng.
 * Nay fail-closed mọi cửa guard/schema/strip, strip thay đúng ô/
 * thân/giá trị bí mật bằng null (SQL: NULL) và giữ nguyên phần
 * lành tính. KHÔNG phá lành tính: cột/part/khóa credential
 * null/rỗng/không có, metadata pinLength/shipping, văn xuôi phẩy/
 * hai chấm, GUID và []/0/null/false thật giữ nguyên văn.
 * Residual giữ nguyên vòng 21/24: một dòng kv đơn lẻ theo hợp
 * đồng redact nhật ký, dòng log có tiền tố thời gian, giá trị
 * Bearer/Basic dưới khóa lành tính.
 */
const SECRET = 'SECRETVAL';
const benign = {
  name: 'Hạng mục', score: 0, flag: false, empty: [], nothing: null,
};

const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');
const rot13 = (s: string) =>
  s.replace(/[a-zA-Z]/g, (ch) => {
    const base = ch <= 'Z' ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + 13) % 26) + base);
  });

function expectBlocked(data: string) {
  expect(hasNonNullSecretField({ data }), data).toBe(true);
  const out = stripPayload({ xm: 'A', data }).data as string;
  expect(out, data).not.toContain(SECRET);
  expect(out, data).not.toContain('123456');
  expect(hasNonNullSecretField({ data: out }), data).toBe(false);
  return out;
}

function expectBenign(data: string) {
  expect(hasNonNullSecretField({ ...benign, data }), data).toBe(false);
  expect(stripPayload({ data }).data, data).toBe(data);
}

describe('mrqc r25 s4 — bảng/multipart/tiếp nối/cặp pipe-colon không lách', () => {
  it('bảng CSV/TSV/PSV/markdown/HTML/SQL: cột credential, ô bí mật', () => {
    const cases = [
      `xm,token,px\nA,${SECRET},0\nB,null,1`,
      `xm,token,px\r\n"A, x","${SECRET}",0\r\n`,
      `xm;token;px\nA;${SECRET};0`,
      `xm\ttoken\tpx\nA\t${SECRET}\t0`,
      `xm|token|px\nA|${SECRET}|0`,
      `xm,otp,px\nA,123456,0`,
      `xm,matKhau,px\nA,${SECRET},0`,
      `| xm | token | px |\n| --- | --- | --- |\n| A | ${SECRET} | 0 |`,
      `xm | token | px\n--- | --- | ---\nA | ${SECRET} | 0`,
      `<table><tr><th>xm</th><th>token</th><th>px</th></tr>` +
        `<tr><td>A</td><td>${SECRET}</td><td>0</td></tr></table>`,
      `INSERT INTO t (xm, token, px) VALUES ('A', '${SECRET}', 0), ('B', NULL, 1)`,
      `insert into dbo.t ([xm], [token], [px]) values (N'A', N'${SECRET}', 0)`,
      `UPDATE t SET xm = 'A', token = '${SECRET}' WHERE px = 0`,
      `SELECT xm FROM t WHERE px = 0 AND token = '${SECRET}'`,
      rot13(`xm,token,px\nA,${SECRET},0`),
      b64(`xm,token,px\nA,${SECRET},0`),
    ];
    for (const data of cases) expectBlocked(data);

    expect(stripPayload({ data: `xm,token,px\nA,${SECRET},0` }).data).toBe(
      'xm,token,px\nA,null,0',
    );
    expect(
      stripPayload({
        data: `| xm | token | px |\n| --- | --- | --- |\n| A | ${SECRET} | 0 |`,
      }).data,
    ).toBe('| xm | token | px |\n| --- | --- | --- |\n| A | null | 0 |');
    expect(
      stripPayload({
        data: `INSERT INTO t (xm, token, px) VALUES ('A', '${SECRET}', 0)`,
      }).data,
    ).toBe("INSERT INTO t (xm, token, px) VALUES ('A', NULL, 0)");
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: `xm,token,px\nA,${SECRET},0`,
      }).success,
    ).toBe(false);

    const benignCases = [
      'xm,token,px\nA,null,0\nB,,1',
      'xm,shipping,pinLength\nA,false,6',
      'xm;token;px\r\nA;null;0\r\n',
      '| xm | token | px |\n| --- | --- | --- |\n| A | null | 0 |',
      '<table><tr><th>xm</th><th>token</th></tr>' +
        '<tr><td>A</td><td>null</td></tr></table>',
      "INSERT INTO t (xm, token, px) VALUES ('A', NULL, 0), ('B', '', 1)",
      "SELECT xm FROM t WHERE px = 0 AND token IS NULL",
      'Họ tên, tuổi, ghi chú\nNguyễn Văn A, 0, ổn định',
      b64('xm,token,px\nA,null,0'),
    ];
    for (const data of benignCases) expectBenign(data);
  });

  it('multipart form-data: part name credential, thân bí mật', () => {
    const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
    const body = (tokenValue: string) =>
      `${boundary}\r\nContent-Disposition: form-data; name="xm"\r\n\r\nA\r\n` +
      `${boundary}\r\nContent-Disposition: form-data; name="token"\r\n\r\n${tokenValue}\r\n` +
      `${boundary}--\r\n`;
    expectBlocked(body(SECRET));
    expect(stripPayload({ data: body(SECRET) }).data).toBe(body('null'));
    expectBlocked(
      `--B\nContent-Disposition: form-data; name='otp'\n` +
        `Content-Type: text/plain\n\n123456\n--B--\n`,
    );
    expectBlocked(
      `--B\r\nContent-Disposition: form-data; name=password; filename="a.txt"\r\n` +
        `Content-Type: text/plain\r\n\r\n${SECRET}\r\n--B--\r\n`,
    );
    expectBenign(body('null'));
    expectBenign(body(''));
    expectBenign(
      `--B\r\nContent-Disposition: form-data; name="shipping"\r\n\r\nfalse\r\n--B--\r\n`,
    );
  });

  it('mapping giá trị dòng sau/block scalar/gấp dòng/tiền tố diff-quote-bullet', () => {
    const cases = [
      `xm: A\ntoken:\n  ${SECRET}\npx: 0`,
      `xm: A\r\ntoken:\r\n  ${SECRET}\r\npx: 0\r\n`,
      `xm: A\ntoken: |\n  ${SECRET}\npx: 0`,
      `xm: A\ntoken: >-\n  ${SECRET}\npx: 0`,
      `xm: A\ntoken:\n- ${SECRET}\npx: 0`,
      `Authorization: Bearer\r\n ${SECRET}\r\nContent-Type: application/json\r\n`,
      ` xm: A\n+token: ${SECRET}\n px: 0`,
      `-xm: A\n-token: ${SECRET}\n-px: 0`,
      `> xm: A\n> token: ${SECRET}\n> px: 0`,
      `* xm: A\n* token: ${SECRET}\n* px: 0`,
      `+XM=A\n+TOKEN=${SECRET}\n+PX=0`,
    ];
    for (const data of cases) expectBlocked(data);

    expect(
      stripPayload({ data: `xm: A\ntoken: |\n  ${SECRET}\npx: 0` }).data,
    ).toBe('xm: A\ntoken: null\npx: 0');
    expect(
      stripPayload({ data: `xm: A\ntoken:\n  ${SECRET}\npx: 0` }).data,
    ).toBe('xm: A\ntoken:\n  null\npx: 0');
    expect(
      stripPayload({
        data: `Authorization: Bearer\r\n ${SECRET}\r\nContent-Type: application/json\r\n`,
      }).data,
    ).toBe('Authorization: null\r\nContent-Type: application/json\r\n');
    expect(
      stripPayload({ data: ` xm: A\n+token: ${SECRET}\n px: 0` }).data,
    ).toBe(' xm: A\n+token: null\n px: 0');

    const benignCases = [
      'xm: A\ntoken:\n  null\npx: 0',
      'xm: A\ntoken: |\n  null\npx: 0',
      'xm: A\ntoken:\npx: 0\nflag: false\nempty: []\nnothing: null',
      '> xm: A\n> token: null\n> px: 0',
      ' xm: A\n+token: null\n px: 0',
      '<p>Ghi chú: token=<redacted>, session: không có</p>\r\n<p>px: 0</p>',
    ];
    for (const data of benignCases) expectBenign(data);
  });

  it('danh sách cặp pipe và cặp khóa:giá trị ;/,/khoảng trắng', () => {
    const cases = [
      `a=b|token=${SECRET}|px=0`,
      `a=b|otp=123456|px=0`,
      `a:b;token:${SECRET};px:0`,
      `xm: A, token: ${SECRET}, px: 0`,
      `xm: A token: ${SECRET} px: 0`,
      `xm: A; matKhau: ${SECRET}; px: 0`,
    ];
    for (const data of cases) expectBlocked(data);
    expect(stripPayload({ data: `a=b|token=${SECRET}|px=0` }).data).toBe(
      'a=b|token=null|px=0',
    );
    expect(
      stripPayload({ data: `xm: A, token: ${SECRET}, px: 0` }).data,
    ).toBe('xm: A, token: null, px: 0');

    const benignCases = [
      'a=b|token=null|px=0',
      'xm: A, token: null, px: 0',
      'xm: A token: null px: 0 flag: false',
      'Họ tên: Nguyễn Văn A, tuổi: 0, ghi chú: ổn định',
      'q=a,b&px=0&flag=false',
      '6d5752a7-234a-403e-aa1c-df8b45d3469f',
    ];
    for (const data of benignCases) expectBenign(data);
    expect(hasNonNullSecretField(benign)).toBe(false);
    expect(stripPayload(benign)).toEqual(benign);
  });
});
