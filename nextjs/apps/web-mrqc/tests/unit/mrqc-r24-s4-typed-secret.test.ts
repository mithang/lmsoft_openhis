import { describe, expect, it } from 'vitest';
import { QcItemSchema } from '@/lib/mrqc-api';
import { hasNonNullSecretField, stripPayload } from '@/lib/strip-payload';

/**
 * mrqc vòng 24 S4 — container văn bản cấu trúc dạng dòng/cặp/URL
 * còn sót sau vòng 21/23: scanner mapping chỉ tách dòng LF nên
 * YAML/TOML/INI/env/HTTP header ngắt dòng CRLF (chuẩn HTTP, config
 * Windows/.NET) hoặc CR/LS/PS/NEL qua guard/strip nguyên vẹn; danh
 * sách cặp chỉ nhận phân cách ;/& không rỗng ở giữa nên connection
 * string .NET thật (khóa có khoảng trắng Data Source/User Id, dấu
 * ; cuối, giá trị quote/brace), cặp phẩy, logfmt/conninfo cách nhau
 * bằng khoảng trắng đều lách; mật khẩu trong URL userinfo
 * (scheme://user:pass@host) chưa được xét. Nay fail-closed mọi cửa
 * guard/schema/strip, strip thay đúng span giá trị bí mật bằng null
 * và giữ nguyên phần lành tính kể cả CRLF/dấu phân cách cuối.
 * KHÔNG phá lành tính: credential null/rỗng trong chính các dạng
 * trên, URL không mật khẩu (port/path @/mailto), metadata
 * pinLength/shipping, văn xuôi phẩy, GUID và []/0/null/false thật
 * giữ nguyên văn. Residual giữ nguyên vòng 21: một dòng kv đơn lẻ
 * theo hợp đồng redact nhật ký, dòng log có tiền tố thời gian.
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

describe('mrqc r24 s4 — ngắt dòng/phân cách cặp/URL userinfo không lách', () => {
  it('mapping/header/env CRLF-CR-LS-PS-NEL chứa bí mật fail-closed, strip giữ ngắt dòng', () => {
    const breaks = ['\r\n', '\r', '\u2028', '\u2029', '\u0085'];
    for (const br of breaks) {
      const yaml = `xm: Nguyễn Văn A${br}token: ${SECRET}${br}px: 0`;
      expect(hasNonNullSecretField({ data: yaml }), JSON.stringify(br)).toBe(true);
      expect(stripPayload({ data: yaml }).data).toBe(
        `xm: Nguyễn Văn A${br}token: null${br}px: 0`,
      );
    }
    const cases = [
      `Authorization: Bearer ${SECRET}\r\nContent-Type: application/json\r\n`,
      `TOKEN=${SECRET}\r\nXM=A\r\nPX=0\r\n`,
      `[auth]\r\ntoken = "${SECRET}"\r\npx = 0\r\n`,
      `xm: A\ntoken: ${SECRET}\npx: 0\r\n`,
      `- xm: A\r\n- password: ${SECRET}\r\n`,
      `otp: 123456\r\npx: 0\r\n`,
      `matKhau: ${SECRET}\r\npx: 0`,
      rot13(`xm: A\r\ntoken: ${SECRET}\r\npx: 0`),
      b64(`xm: A\r\ntoken: ${SECRET}\r\npx: 0`),
    ];
    for (const data of cases) {
      expect(hasNonNullSecretField({ data }), data).toBe(true);
      const out = stripPayload({ xm: 'A', data }).data;
      expect(out, data).not.toContain(SECRET);
      expect(out, data).not.toContain('123456');
      expect(hasNonNullSecretField({ data: out }), data).toBe(false);
    }
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: `xm: A\r\ntoken: ${SECRET}\r\npx: 0`,
      }).success,
    ).toBe(false);
    // Lành tính CRLF giữ nguyên văn từng byte, []/0/null/false thật.
    const benignCases = [
      'xm: Nguyễn Văn A\r\ntoken: null\r\npx: 0\r\nflag: false\r\nempty: []\r\nnothing: null\r\n',
      'Authorization: null\r\nContent-Type: application/json\r\n',
      'TOKEN=null\r\nXM=A\r\nPX=0\r\n',
      'shipping: false\r\npinLength: 6\r\npx: 0\r\n',
      '<p>Ghi chú: token=null, session: không có</p>\r\n<p>px: 0</p>',
      b64('xm: A\r\ntoken: null\r\npx: 0\r\n'),
    ];
    for (const data of benignCases) {
      expect(hasNonNullSecretField({ ...benign, data }), data).toBe(false);
      expect(stripPayload({ data }).data, data).toBe(data);
    }
    expect(
      QcItemSchema.safeParse({ Id: 1, Name: 'A', data: benignCases[0] }).success,
    ).toBe(true);
  });

  it('danh sách cặp: phân cách cuối/đầu/rỗng, phẩy, khoảng trắng, connection-string .NET', () => {
    const cases = [
      `a=b;token=${SECRET};`,
      `a=b&token=${SECRET}&`,
      `;a=b;token=${SECRET}`,
      `a=b;;token=${SECRET}`,
      `a=b,token=${SECRET}`,
      `a=b, token=${SECRET},`,
      `level=info token=${SECRET} px=0`,
      `level=info\ttoken=${SECRET}\tpx=0`,
      `time=2027-01-01T00:00:00Z level=info msg="hello world" token=${SECRET}`,
      `host=db port=5432 dbname=his user=sa password=${SECRET}`,
      `host=db password='${SECRET}' user=sa`,
      `Data Source=db;Initial Catalog=his;User Id=sa;Password=${SECRET};`,
      `Server=my server;Database=his;Password="${SECRET}";`,
      `a="x;y";token=${SECRET}`,
      `Server=db;Password={${SECRET};x};Database=his`,
      `a=b, otp=123456`,
      `level=info matKhau=${SECRET} px=0`,
      `q=a,b&token=${SECRET}`,
    ];
    for (const data of cases) {
      expect(hasNonNullSecretField({ data }), data).toBe(true);
      const out = stripPayload({ xm: 'A', data }).data;
      expect(out, data).not.toContain(SECRET);
      expect(out, data).not.toContain('123456');
      expect(hasNonNullSecretField({ data: out }), data).toBe(false);
    }
    // Strip giữ nguyên cấu trúc/dấu phân cách, chỉ thay giá trị.
    expect(
      stripPayload({
        data: `Data Source=db;Initial Catalog=his;User Id=sa;Password=${SECRET};`,
      }).data,
    ).toBe('Data Source=db;Initial Catalog=his;User Id=sa;Password=null;');
    expect(stripPayload({ data: `level=info token=${SECRET} px=0` }).data).toBe(
      'level=info token=null px=0',
    );
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A',
        data: `Data Source=db;User Id=sa;Password=${SECRET};`,
      }).success,
    ).toBe(false);

    const benignCases = [
      'a=b;token=null;',
      'px=0,flag=false,empty=,nothing=null',
      'level=info token=null px=0 flag=false',
      'Data Source=db;Initial Catalog=his;User Id=sa;Password=null;',
      'Data Source=db;Password=;',
      'host=db port=5432 user=sa password=null',
      'Họ tên: Nguyễn Văn A, tuổi: 0, ghi chú: ổn định',
      'q=a,b&px=0&flag=false',
    ];
    for (const data of benignCases) {
      expect(hasNonNullSecretField({ ...benign, data }), data).toBe(false);
      expect(stripPayload({ data }).data, data).toBe(data);
    }
  });

  it('mật khẩu URL userinfo fail-closed, URL lành tính giữ nguyên', () => {
    const cases = [
      `postgres://user:${SECRET}@db:5432/his`,
      `https://user:${SECRET}@example.com/path?px=0`,
      `redis://:${SECRET}@host:6379/0`,
      `mongodb+srv://admin:${SECRET}@cluster.example.net/his?retryWrites=true`,
      `https://user:${SECRET}%40x@example.com/`,
      `<a href="https://user:${SECRET}@example.com/x?px=0">A</a>`,
      `amqp://guest:${SECRET}@host/vhost`,
      `//user:${SECRET}@example.com/x`,
      `<a href="//user:${SECRET}@example.com/x">A</a>`,
      `url: postgres://user:${SECRET}@db/his\npx: 0`,
    ];
    for (const data of cases) {
      expect(hasNonNullSecretField({ data }), data).toBe(true);
      const out = stripPayload({ xm: 'A', data }).data;
      expect(out, data).not.toContain(SECRET);
      expect(hasNonNullSecretField({ data: out }), data).toBe(false);
    }
    expect(
      stripPayload({ data: `postgres://user:${SECRET}@db:5432/his` }).data,
    ).toBe('postgres://user:null@db:5432/his');
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: `postgres://user:${SECRET}@db/his`,
      }).success,
    ).toBe(false);

    const benignCases = [
      'https://example.com:8080/path@x?px=0&flag=false',
      'https://user@example.com/path',
      'https://example.com/@user',
      'mailto:user@example.com',
      'postgres://user:null@db:5432/his',
      'postgres://user@db:5432/his',
      '//example.com/x?px=0',
      '//user:null@example.com/x',
      'https://example.com/x?email=user@example.com&px=0',
      '6d5752a7-234a-403e-aa1c-df8b45d3469f',
    ];
    for (const data of benignCases) {
      expect(hasNonNullSecretField({ ...benign, data }), data).toBe(false);
      expect(stripPayload({ data }).data, data).toBe(data);
    }
    // []/0/null/false nghiệp vụ thật không đổi qua guard/strip.
    expect(hasNonNullSecretField(benign)).toBe(false);
    expect(stripPayload(benign)).toEqual(benign);
  });
});
