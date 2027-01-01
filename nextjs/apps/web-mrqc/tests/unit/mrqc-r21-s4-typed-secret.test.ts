import { describe, expect, it } from 'vitest';
import { RecordContentSchema } from '@/lib/emr-record-content';
import { QcItemSchema } from '@/lib/mrqc-api';
import { hasNonNullSecretField } from '@/lib/secret-guard';
import {
  snapshotPayloadValue,
  stripJsonString,
  stripPayload,
} from '@/lib/strip-payload';

/**
 * mrqc vòng 21 S4 — container cấu trúc phi-JSON còn sót: XML/HTML
 * (phần tử/thuộc tính credential, cặp name-value/content của input/
 * meta, query trong href), khối YAML/TOML/INI/env/header nhiều dòng,
 * query/form/cookie nhiều cặp, PHP serialize, JWT/PEM khóa riêng,
 * data-URI bọc JSON/XML/YAML, hex phân cách/base58/Caesar/Atbash/
 * ROT47, mảng byte/số-ký tự/hex-string, SharedArrayBuffer và
 * container mờ WebAssembly.Memory/MessagePort. Nay fail-closed mọi
 * cửa guard/schema/strip, strip thay giá trị bí mật bằng null và
 * giữ phần lành tính.
 * KHÔNG phá lành tính: HTML toàn văn thật (bảng/style/script lành
 * tính, ảnh data:image, entity, input type=password rỗng, nhãn
 * for=password, data-token-count/cookie-consent/password-strength,
 * href query nghiệp vụ, chữ token=null trong văn xuôi, []/0/null/
 * false) qua schema và giữ nguyên văn từng byte; YAML/query/XML
 * lành tính (credential null/rỗng, []/0/null/false) giữ nguyên văn.
 * Residual: một dòng văn xuôi/nhật ký dạng khóa=giá trị đơn lẻ vẫn
 * theo hợp đồng redact nhật ký vòng 6, tên khóa tùy ý ngoài nhận
 * diện credential, khóa XOR lặp dài hơn mẫu, trap lật sau mọi lượt
 * đối chiếu (snapshot/strip vẫn chốt bản sao).
 */
const SECRET = 'SECRETVAL';
const SECRET_JSON = `{"token":"${SECRET}","xm":"Nguyễn Văn A","px":0}`;
const BENIGN_JSON =
  '{"xm":"Nguyễn Văn A","px":0,"flag":false,"empty":[],"nothing":null}';
const benign = {
  name: 'Hạng mục 🏥', score: 0, flag: false, empty: [], nothing: null,
  publicKey: 'pub', author: 'Tác giả', shipping: false, monkey: [],
};

const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');
const utf8 = (s: string) => new TextEncoder().encode(s);

function base58Encode(bytes: Uint8Array): string {
  const alpha = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  let n = 0n;
  for (const byte of bytes) n = n * 256n + BigInt(byte);
  let out = '';
  while (n > 0n) {
    out = alpha[Number(n % 58n)] + out;
    n /= 58n;
  }
  for (const byte of bytes) {
    if (byte !== 0) break;
    out = `1${out}`;
  }
  return out;
}
function base58Decode(text: string): string {
  const alpha = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  let n = 0n;
  for (const ch of text) n = n * 58n + BigInt(alpha.indexOf(ch));
  const bytes: number[] = [];
  while (n > 0n) {
    bytes.unshift(Number(n % 256n));
    n /= 256n;
  }
  return Buffer.from(bytes).toString('utf8');
}
const caesar = (text: string, shift: number) =>
  text.replace(/[a-z]/gi, (ch) => {
    const base = ch <= 'Z' ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + shift) % 26) + base);
  });
const atbash = (text: string) =>
  text.replace(/[a-z]/gi, (ch) =>
    String.fromCharCode((ch <= 'Z' ? 155 : 219) - ch.charCodeAt(0)));
const rot47 = (text: string) =>
  text.replace(/[!-~]/g, (ch) =>
    String.fromCharCode(33 + ((ch.charCodeAt(0) - 33 + 47) % 94)));
const delimitedHex = (text: string, sep: string, prefix = '') =>
  [...utf8(text)]
    .map((byte) => `${prefix}${byte.toString(16).padStart(2, '0')}`)
    .join(sep);
const undelimitedHex = (text: string) =>
  Buffer.from(
    text.split(/[:,-]/).map((part) => Number.parseInt(part.replace(/^0x/, ''), 16)),
  ).toString('utf8');

/** HTML toàn văn mô phỏng văn bản DCWriter thật, không chứa bí mật. */
function realRecordHtml(): string {
  const png1x1 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';
  const rows = Array.from({ length: 40 }, (_, i) =>
    `<tr><td>Chỉ số ${i}</td><td>0</td><td>false</td><td>[]</td><td>null</td></tr>`,
  ).join('');
  const paragraphs = Array.from({ length: 60 }, () =>
    '<p style="margin:0 0 6pt;text-align:justify">Diễn biến bệnh ổn định, ' +
    'tiếp tục theo dõi huyết áp, mạch, nhiệt độ 37 &deg;C &lt; 38 &amp; SpO2 98%.</p>',
  ).join('');
  return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="Bệnh án: toàn văn, px: 0">
<title>Bệnh án Nguyễn Văn A</title>
<style>.note{font-family:'Times New Roman',serif;color:#111}.c{text-align:center}</style>
<script>var meta={px:0,flag:false,empty:[],nothing:null};</script></head>
<body><div style="font-family:'Times New Roman';font-size:14pt;color:#000" data-zz="1"
 data-token-count="0" data-session-count="0" cookie-consent="accepted"
 password-strength="strong" aria-label="token" title="password">
<h1 class="c">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</h1>
<p>Họ tên: <b>Nguyễn Văn A</b>, tuổi: 0, số nhập viện: 12345, mẫu {0} và {1}</p>
<p>Ghi chú: token=null, session: không có, authorization: —, mật khẩu: không ghi</p>
<table border="1" cellspacing="0" cellpadding="4">${rows}</table>
${paragraphs}
<img src="data:image/png;base64,${png1x1}" alt="Chữ ký bác sĩ" width="120">
<a href="https://example.test/ho-so?page=0&amp;flag=false&amp;empty=">Trang sau</a>
<label for="password">Mật khẩu (nếu có)</label>
<input type="password" id="password" name="password" value="">
<input type="hidden" name="px" value="0">
<token-count>0</token-count><session-status>active</session-status>
</div></body></html>`;
}

describe('mrqc r21 s4 — container phi-JSON/data-URI/byte mờ không lách', () => {
  it('HTML toàn văn thật lành tính qua schema, giữ nguyên văn + []/0/null/false', () => {
    const html = realRecordHtml();
    expect(hasNonNullSecretField({ html })).toBe(false);
    const parsed = RecordContentSchema.safeParse({
      html,
      meta: { xm: 'Nguyễn Văn A', px: 0, flag: false, empty: [], nothing: null },
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.html).toBe(html);
      expect(parsed.data.meta).toEqual({
        xm: 'Nguyễn Văn A', px: 0, flag: false, empty: [], nothing: null,
      });
    }
    const stripped = stripPayload({ ...benign, html }) as Record<string, unknown>;
    expect(stripped.html).toBe(html);
    expect(stripped.score).toBe(0);
    expect(stripped.flag).toBe(false);
    expect(stripped.empty).toEqual([]);
    expect(stripped.nothing).toBeNull();
  });

  it('XML/HTML chứa bí mật fail-closed, strip giữ phần lành tính', () => {
    const cases = [
      `<root><xm>Nguyễn Văn A</xm><token>${SECRET}</token><px>0</px></root>`,
      `<root token="${SECRET}"><xm>Nguyễn Văn A</xm></root>`,
      `<div data-token="${SECRET}">Nguyễn Văn A</div>`,
      `<div x-api-key='${SECRET}'>A</div>`,
      `<input type="hidden" name="token" value="${SECRET}">`,
      `<input type="password" name="password" value="${SECRET}">`,
      `<meta name="csrf-token" content="${SECRET}">`,
      `<a href="https://example.test/x?xm=A&amp;token=${SECRET}">A</a>`,
      `<!-- token=${SECRET} --><p>Nguyễn Văn A</p>`,
      `<root><auth><matKhau>${SECRET}</matKhau></auth></root>`,
    ];
    for (const data of cases) {
      expect(hasNonNullSecretField({ data })).toBe(true);
      const out = stripPayload({ xm: 'A', data }) as { data: string };
      expect(out.data).not.toContain(SECRET);
      expect(hasNonNullSecretField({ data: out.data })).toBe(false);
    }
    expect(
      QcItemSchema.safeParse({ Id: 1, Name: 'A', data: cases[0] }).success,
    ).toBe(false);
    // HTML thật gắn thêm thuộc tính bí mật: schema toàn văn chặn.
    const htmlSecret = realRecordHtml().replace(
      '</body>',
      `<div data-token="${SECRET}"></div></body>`,
    );
    expect(
      RecordContentSchema.safeParse({ html: htmlSecret, meta: {} }).success,
    ).toBe(false);
    const strippedHtml = stripPayload({ html: htmlSecret }) as { html: string };
    expect(strippedHtml.html).not.toContain(SECRET);
    expect(strippedHtml.html).toContain('Nguyễn Văn A');
    // XML lành tính giữ nguyên văn.
    for (const data of [
      '<root><xm>A</xm><token>null</token><px>0</px><flag>false</flag></root>',
      '<div data-token-count="0" cookie-consent="accepted">A</div>',
      '<input type="password" name="password" value="">',
    ]) {
      expect(hasNonNullSecretField({ ...benign, data })).toBe(false);
      expect((stripPayload({ data }) as { data: string }).data).toBe(data);
    }
  });

  it('khối YAML/TOML/INI/env/header + query/form/cookie chứa bí mật fail-closed', () => {
    const cases = [
      `xm: Nguyễn Văn A\ntoken: ${SECRET}\npx: 0`,
      `auth:\n  token: ${SECRET}\n  px: 0`,
      `- xm: A\n- password: ${SECRET}`,
      `[auth]\ntoken = "${SECRET}"\npx = 0`,
      `TOKEN=${SECRET}\nXM=A\nPX=0`,
      `Authorization: Bearer ${SECRET}\nContent-Type: application/json`,
      `Cookie: session=${SECRET}\nAccept: application/json`,
      `xm=A&token=${SECRET}&px=0`,
      `session=${SECRET}; xm=A; px=0`,
      `https://example.test/x?xm=A&token=${SECRET}`,
      `https://example.test/callback#access_token=${SECRET}&state=0`,
      `a:2:{s:2:"xm";s:1:"A";s:5:"token";s:9:"${SECRET}";}`,
      'gbxra: FRPERGINY\nkz: N',
    ];
    for (const data of cases) {
      expect(hasNonNullSecretField({ data })).toBe(true);
      const out = stripPayload({ xm: 'A', data }) as { data: string };
      expect(out.data).not.toContain(SECRET);
      expect(hasNonNullSecretField({ data: out.data })).toBe(false);
    }
    expect(
      stripJsonString(`<root><token>${SECRET}</token></root>`, [], 'keep'),
    ).not.toContain(SECRET);
    // Lành tính giữ nguyên văn, kể cả credential null và []/0/null/false.
    const benignCases = [
      'xm: Nguyễn Văn A\ntoken: null\npx: 0\nflag: false\nempty: []\nnothing: null',
      'xm=A&token=null&px=0&flag=false',
      'https://example.test/x?page=0&flag=false&empty=',
      'Authorization: null\nContent-Type: application/json',
      'a:2:{s:2:"xm";s:1:"A";s:5:"token";N;}',
      'gbxra: ahyy\nkz: N',
      '[auth]\ntoken = "null"\npx = 0',
    ];
    for (const data of benignCases) {
      expect(hasNonNullSecretField({ ...benign, data })).toBe(false);
      expect((stripPayload({ data }) as { data: string }).data).toBe(data);
    }
    expect(
      QcItemSchema.safeParse({ Id: 1, Name: 'A', data: benignCases[0] }).success,
    ).toBe(true);
  });

  it('JWT/PEM khóa riêng/data-URI chứa bí mật fail-closed, lành tính giữ nguyên', () => {
    const jwt =
      `${b64('{"alg":"HS256","typ":"JWT"}').replace(/=+$/, '')}.` +
      `${b64('{"sub":"1","xm":"A"}').replace(/=+$/, '')}.c2lnbmF0dXJl`;
    const pem =
      `-----BEGIN PRIVATE KEY-----\n${SECRET}\n-----END PRIVATE KEY-----`;
    const cases = [
      jwt,
      `log ${jwt} hết`,
      pem,
      `data:application/json;base64,${b64(SECRET_JSON)}`,
      `data:application/json;charset=utf-8;base64,${b64(SECRET_JSON)}`,
      `data:application/json,${encodeURIComponent(SECRET_JSON)}`,
      `data:text/xml;base64,${b64(`<root><token>${SECRET}</token></root>`)}`,
      `data:text/yaml,${encodeURIComponent(`xm: A\ntoken: ${SECRET}`)}`,
    ];
    for (const data of cases) {
      expect(hasNonNullSecretField({ data })).toBe(true);
      const out = stripPayload({ xm: 'A', data }) as { data: string | null };
      expect(out.data).not.toBeNull();
      expect(out.data).not.toContain(SECRET);
      expect(hasNonNullSecretField({ data: out.data })).toBe(false);
    }
    expect(
      QcItemSchema.safeParse({ Id: 1, Name: 'A', data: cases[3] }).success,
    ).toBe(false);
    const benignCases = [
      `data:application/json;base64,${b64(BENIGN_JSON)}`,
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=',
      '-----BEGIN PUBLIC KEY-----\nMFwwDQYJKoZIhvcNAQEBBQADSwAwSAJB\n-----END PUBLIC KEY-----',
      'phiên bản 1.2.3, tệp benh-an.v2.html, px 0',
    ];
    for (const data of benignCases) {
      expect(hasNonNullSecretField({ ...benign, data })).toBe(false);
      expect((stripPayload({ data }) as { data: string }).data).toBe(data);
    }
  });

  it('hex phân cách/base58/Caesar/Atbash/ROT47 chứa bí mật fail-closed', () => {
    const cases: Array<{ data: string; decode: (s: string) => string }> = [
      { data: delimitedHex(SECRET_JSON, ':'), decode: undelimitedHex },
      { data: delimitedHex(SECRET_JSON, '-'), decode: undelimitedHex },
      { data: delimitedHex(SECRET_JSON, ',', '0x'), decode: undelimitedHex },
      { data: base58Encode(utf8(SECRET_JSON)), decode: base58Decode },
      { data: caesar(SECRET_JSON, 1), decode: (s) => caesar(s, 25) },
      { data: caesar(SECRET_JSON, 7), decode: (s) => caesar(s, 19) },
      { data: atbash(SECRET_JSON), decode: atbash },
      { data: rot47(SECRET_JSON), decode: rot47 },
      { data: b64(`<root><token>${SECRET}</token><xm>Nguyễn Văn A</xm></root>`),
        decode: (s) => Buffer.from(s, 'base64').toString('utf8') },
      { data: b64(`xm: Nguyễn Văn A\ntoken: ${SECRET}\npx: 0`),
        decode: (s) => Buffer.from(s, 'base64').toString('utf8') },
    ];
    for (const { data, decode } of cases) {
      expect(hasNonNullSecretField({ data })).toBe(true);
      const out = stripPayload({ xm: 'A', data }) as { data: string | null };
      expect(out.data).not.toBeNull();
      const decoded = decode(out.data as string);
      expect(decoded).not.toContain(SECRET);
      expect(decoded).toContain('Nguyễn Văn A');
      expect(hasNonNullSecretField({ data: out.data })).toBe(false);
    }
    const benignCases = [
      delimitedHex(BENIGN_JSON, ':'),
      base58Encode(utf8(BENIGN_JSON)),
      caesar(BENIGN_JSON, 3),
      atbash(BENIGN_JSON),
      rot47(BENIGN_JSON),
      '00:1a:2b:3c:4d:5e',
      '2027-01-01',
    ];
    for (const data of benignCases) {
      expect(hasNonNullSecretField({ ...benign, data })).toBe(false);
      expect((stripPayload({ data }) as { data: string }).data).toBe(data);
    }
  });

  it('mảng byte/ký tự/hex + SharedArrayBuffer + container mờ fail-closed', () => {
    const secretBytes = [...utf8(SECRET_JSON)];
    const benignBytes = [...utf8(BENIGN_JSON)];
    const sabSecret = new SharedArrayBuffer(secretBytes.length);
    new Uint8Array(sabSecret).set(secretBytes);
    const sabBenign = new SharedArrayBuffer(benignBytes.length);
    new Uint8Array(sabBenign).set(benignBytes);
    const channel = new MessageChannel();
    try {
      const secretCases: unknown[] = [
        secretBytes,
        [...SECRET_JSON],
        secretBytes.map((byte) => byte.toString(16).padStart(2, '0')),
        sabSecret,
        new WebAssembly.Memory({ initial: 1 }),
        channel.port1,
      ];
      for (const data of secretCases) {
        expect(hasNonNullSecretField({ data })).toBe(true);
        const out = stripPayload({ xm: 'A', data }) as { data: unknown };
        expect(out.data).toBeNull();
      }
      expect(() => snapshotPayloadValue({ data: new WebAssembly.Memory({ initial: 1 }) }))
        .toThrow();
      // Lành tính giữ nguyên giá trị, []/0/null/false không đổi.
      for (const data of [
        benignBytes,
        [...BENIGN_JSON],
        benignBytes.map((byte) => byte.toString(16).padStart(2, '0')),
        [0, 1, 2, 3],
        [],
      ]) {
        expect(hasNonNullSecretField({ ...benign, data })).toBe(false);
        expect((stripPayload({ data }) as { data: unknown }).data).toEqual(data);
      }
      expect(hasNonNullSecretField({ data: sabBenign })).toBe(false);
      // Snapshot SAB là bản sao độc lập, sửa bản gốc không đổi bản chốt.
      const snap = snapshotPayloadValue({ data: sabBenign }) as {
        data: SharedArrayBuffer;
      };
      expect(snap.data).toBeInstanceOf(SharedArrayBuffer);
      expect(snap.data).not.toBe(sabBenign);
      new Uint8Array(sabBenign)[0] = 0x21;
      expect(new Uint8Array(snap.data)[0]).toBe(benignBytes[0]);
    } finally {
      channel.port1.close();
      channel.port2.close();
    }
  });
});
