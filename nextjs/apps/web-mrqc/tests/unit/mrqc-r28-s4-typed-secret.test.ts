import { describe, expect, it } from 'vitest';
import { AppTokenSchema } from '@/lib/manage-api';
import { QcItemSchema } from '@/lib/mrqc-api';
import {
  hasNonNullSecretField,
  snapshotPayloadValue,
  stripPayload,
} from '@/lib/strip-payload';
import { SysUserPageDataSchema } from '@/lib/users';

/**
 * mrqc vòng 28 S4 — họ JWK/JWKS/COSE_Key còn sót sau vòng 27:
 * thành viên khóa riêng RFC 7518 là tên một ký tự (d/p/q/dp/dq/
 * qi/k, oth, priv của AKP) nên không khớp mảnh credential nào;
 * {kty:'oct',k}, {kty:'RSA',n,e,d,p,q...}, {kty:'EC',crv,x,y,d},
 * JWKS {keys:[...]} và COSE_Key nhãn số {1:2,-2:x,-4:d} qua
 * guard/strip/schema passthrough nguyên vẹn, kể cả JSON/base64/
 * YAML/XML/plist-dict chứa JWK. Nay nhận diện theo ngữ cảnh kty
 * tường minh hoặc hình dạng JWK mạnh khi thiếu kty (n+e+d,
 * crv+x+d, k+kid/alg, priv+pub) rồi fail-closed; JWK công khai
 * (n/e/x/y/kid/alg/use/key_ops/x5c), khóa d/p/q nghiệp vụ ngoài
 * ngữ cảnh JWK, []/0/null/false, GetAppToken Token JWT, lưới
 * người dùng limit=100 và nhật ký lành tính giữ nguyên, không
 * chặn oan như vòng 21-23. Residual: columnar headers/rows và
 * plist tổng quát (ngoài dict JWK) vẫn là họ riêng chưa đóng.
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

describe('mrqc r28 s4 — JWK/JWKS/COSE thành viên khóa riêng d/p/q/k', () => {
  it('JWK tường minh mọi kty + JWKS + COSE bị chặn/strip, phần công khai giữ nguyên', () => {
    const cases: unknown[] = [
      { data: { kty: 'oct', k: SECRET, kid: 'k1', alg: 'HS256' } },
      {
        data: {
          kty: 'RSA', n: 'modulusvalue', e: 'AQAB', d: SECRET,
          p: 'pvalue01', q: 'qvalue01', dp: 'dpvalue1',
          dq: 'dqvalue1', qi: 'qivalue1', kid: 'rsa1',
        },
      },
      { data: { kty: 'EC', crv: 'P-256', x: 'xvalue01', y: 'yvalue01', d: SECRET } },
      { data: { kty: 'OKP', crv: 'Ed25519', x: 'xvalue01', d: SECRET } },
      { data: { kty: 'AKP', alg: 'ML-DSA-65', pub: 'pubvalue', priv: SECRET } },
      // JWKS: một khóa riêng lẫn trong khóa công khai.
      {
        data: {
          keys: [
            { kty: 'RSA', n: 'modulusvalue', e: 'AQAB', kid: 'pub1' },
            { kty: 'oct', k: SECRET, kid: 'sym1' },
          ],
        },
      },
      // Biến thể hoa/khoảng trắng/gạch dưới của tên thành viên (.NET
      // JsonWebKey dùng Kty/D/K/DP...), kty thường hóa.
      { data: { Kty: ' RSA ', N: 'modulusvalue', E: 'AQAB', D: SECRET, DP: 'dpvalue1' } },
      { data: { kty: 'oct', ' K ': SECRET } },
      { data: { kty: 'EC', _d: SECRET, crv: 'P-384' } },
      // Tên thành viên mã hóa percent/entity/escape.
      { data: { kty: 'oct', '%6b': SECRET } },
      { data: { kty: 'EC', '&#100;': SECRET } },
      { data: { '%6b%74%79': 'oct', k: SECRET } },
      // oth: thông tin số nguyên tố khác của RSA.
      {
        data: {
          kty: 'RSA', n: 'modulusvalue', e: 'AQAB',
          oth: [{ r: 'rvalue01', d: SECRET, t: 'tvalue01' }],
        },
      },
      // COSE_Key nhãn số: EC2/OKP -4=d, RSA -3=d/-4=p, symmetric -1=k.
      { data: { '1': 2, '-1': 1, '-2': 'xvalue01', '-3': 'yvalue01', '-4': SECRET } },
      { data: { '1': 3, '-1': 'modulusvalue', '-2': 'AQAB', '-3': SECRET, '-4': 'pvalue01' } },
      { data: { '1': 4, '-1': SECRET, '2': 'kid-sym' } },
      { data: new Map<unknown, unknown>([[1, 2], [-2, 'xvalue01'], [-4, SECRET]]) },
      { data: new Map([['kty', 'oct'], ['k', SECRET]]) },
      // Lồng sâu trong mảng/object nghiệp vụ.
      { rows: [{ xm: 'A', px: 0 }, { meta: { jwk: { kty: 'oct', k: SECRET } } }] },
    ];
    for (const payload of cases) expectBlocked(payload);

    // Strip chỉ gỡ thành viên riêng, giữ nguyên phần công khai +
    // []/0/null/false nghiệp vụ; preserve tường minh không cứu được.
    expect(
      stripPayload({
        data: {
          kty: 'RSA', n: 'modulusvalue', e: 'AQAB', d: SECRET,
          p: 'pvalue01', kid: 'rsa1', px: 0, flag: false,
          empty: [], nothing: null,
        },
      }),
    ).toEqual({
      data: {
        kty: 'RSA', n: 'modulusvalue', e: 'AQAB', kid: 'rsa1',
        px: 0, flag: false, empty: [], nothing: null,
      },
    });
    expect(
      stripPayload({ data: { kty: 'oct', k: SECRET, kid: 'k1' } }, ['k']),
    ).toEqual({ data: { kty: 'oct', kid: 'k1' } });
    expect(
      QcItemSchema.safeParse({
        Id: 1, Name: 'A', data: { kty: 'oct', k: SECRET },
      }).success,
    ).toBe(false);

    // Thành viên riêng null: guard không chặn, strip gỡ như
    // token:null; 0/false/[] dưới thành viên riêng vẫn fail-closed
    // như khóa credential, []/0/null/false lành tính giữ nguyên.
    const nullish = {
      data: {
        kty: 'RSA', n: 'modulusvalue', e: 'AQAB', d: null,
        px: 0, flag: false, empty: [], nothing: null,
      },
    };
    expect(hasNonNullSecretField(nullish)).toBe(false);
    expect(stripPayload(nullish)).toEqual({
      data: {
        kty: 'RSA', n: 'modulusvalue', e: 'AQAB',
        px: 0, flag: false, empty: [], nothing: null,
      },
    });
    for (const value of [[], 0, false]) {
      expect(hasNonNullSecretField({ data: { kty: 'EC', d: value } })).toBe(true);
    }
  });

  it('thiếu kty nhưng hình dạng JWK mạnh bị chặn; d/p/q/k nghiệp vụ giữ nguyên', () => {
    const secretCases: unknown[] = [
      { data: { n: 'modulusvalue', e: 'AQAB', d: SECRET, kid: 'rsa1' } },
      { data: { crv: 'P-256', x: 'xvalue01', y: 'yvalue01', d: SECRET } },
      { data: { crv: 'Ed25519', x: 'xvalue01', d: SECRET } },
      { data: { k: SECRET, kid: 'sym1', alg: 'HS256', use: 'sig' } },
      { data: { pub: 'pubvalue', priv: SECRET, alg: 'ML-DSA-65' } },
      { data: { p: 'pvalue01', q: 'qvalue01', dp: 'dpvalue1', n: 'modulusvalue' } },
    ];
    for (const payload of secretCases) expectBlocked(payload);

    const benignCases: unknown[] = [
      // JWK công khai đầy đủ mọi kty.
      {
        data: {
          kty: 'RSA', n: 'modulusvalue', e: 'AQAB', kid: 'rsa1',
          alg: 'RS256', use: 'sig', key_ops: ['verify'],
          x5c: ['MIIBcert'], x5t: 'thumbprint',
          px: 0, flag: false, empty: [], nothing: null,
        },
      },
      { data: { kty: 'EC', crv: 'P-256', x: 'xvalue01', y: 'yvalue01', kid: 'ec1' } },
      { data: { kty: 'OKP', crv: 'Ed25519', x: 'xvalue01', kid: 'okp1' } },
      { data: { keys: [{ kty: 'RSA', n: 'modulusvalue', e: 'AQAB' }] } },
      // COSE công khai: -2/-3 là x/y, không có nhãn riêng.
      { data: { '1': 2, '-1': 1, '-2': 'xvalue01', '-3': 'yvalue01' } },
      // d/p/q/k/n/e/x/y nghiệp vụ ngoài ngữ cảnh JWK.
      {
        data: {
          d: '2027-01-01', p: 0, q: false, k: 'Khoa nội',
          n: 'Nguyễn Văn A', e: 'a@benhvien.vn', x: 0, y: null,
          empty: [], nothing: null,
        },
      },
      // Hình dạng gần JWK nhưng giá trị không phải base64url khóa:
      // tên/email/ngày không bị chặn oan.
      { data: { n: 'Nguyễn Văn A', e: 'a@benhvien.vn', d: '2027-01-01' } },
      { data: { n: 100, e: 2.5, d: '2027-01-01', px: 0 } },
      { data: { k: 'K01', kid: 'khoa-noi', xm: 'Nguyễn Văn A' } },
      // GUID/hex/base64/tên Việt lành tính như vòng 27.
      {
        data: {
          id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          code: '0123456789abcdef0123456789abcdef',
          note: b64('Khoa nội — hồ sơ bệnh án Nguyễn Văn A'),
          xm: 'Nguyễn Văn A', px: 0, flag: false,
        },
      },
    ];
    for (const payload of benignCases) expectBenign(payload);
  });

  it('chuỗi JSON/trùng khóa/base64/YAML/XML/plist-dict/query chứa JWK riêng bị chặn', () => {
    const cases: unknown[] = [
      { data: JSON.stringify({ kty: 'oct', k: SECRET, kid: 'k1' }) },
      // Khóa trùng: d bí mật trước, null sau; kty bị che bởi null sau.
      { data: `{"kty":"RSA","n":"modulusvalue","d":"${SECRET}","d":null}` },
      { data: `{"meta":{"kty":"oct","kty":null,"k":"${SECRET}"}}` },
      { data: `{'kty':'oct','k':'${SECRET}'}` },
      { data: b64(JSON.stringify({ kty: 'EC', crv: 'P-256', d: SECRET })) },
      // YAML/TOML/env nhiều dòng, cả thứ tự d trước kty.
      { data: `kty: oct\nk: ${SECRET}\nkid: k1` },
      { data: `d = "${SECRET}"\nkty = "RSA"\nn = "modulusvalue"` },
      { data: `KTY=oct\nK=${SECRET}` },
      // Query/form trọn chuỗi.
      { data: `kty=oct&k=${SECRET}&kid=k1` },
      // XML phần tử/thuộc tính + plist dict key/string.
      { data: `<jwk><kty>RSA</kty><n>modulusvalue</n><d>${SECRET}</d></jwk>` },
      { data: `<jwk kty="oct" k="${SECRET}" kid="k1"/>` },
      // XML hình dạng mạnh thiếu kty (n/e/d thuộc tính + phần tử).
      { data: `<jwk n="modulusvalue" e="AQAB" d="${SECRET}"/>` },
      { data: `<jwk><n>modulusvalue</n><e>AQAB</e><d>${SECRET}</d></jwk>` },
      { data: `n: modulusvalue\ne: AQAB\nd: ${SECRET}` },
      {
        data:
          '<plist version="1.0"><dict>' +
          '<key>kty</key><string>oct</string>' +
          `<key>k</key><string>${SECRET}</string>` +
          '</dict></plist>',
      },
    ];
    for (const payload of cases) expectBlocked(payload);

    expect(stripPayload({ data: `kty: oct\nk: ${SECRET}\nkid: k1` }).data)
      .toBe('kty: oct\nk: null\nkid: k1');

    const benignCases: unknown[] = [
      { data: JSON.stringify({ kty: 'RSA', n: 'modulusvalue', e: 'AQAB', px: 0 }) },
      { data: 'kty: RSA\nn: modulusvalue\ne: AQAB\nkid: rsa1' },
      { data: 'kty: RSA\nd: null\npx: 0' },
      { data: 'kty=RSA&n=modulusvalue&e=AQAB' },
      { data: '<jwk><kty>RSA</kty><n>modulusvalue</n><e>AQAB</e></jwk>' },
      // Nhật ký: một dòng kv đơn lẻ + dòng log tiền tố thời gian
      // nhắc kty/d ngày tháng không bị chặn oan (hợp đồng vòng 24).
      { data: 'd: 2027-01-01' },
      { data: '2027-01-01T08:00:00 INFO GetAppToken kty=RSA kid=rsa1 d=2027-01-01 px=0' },
      {
        data: [
          { time: '2027-01-01T08:00:00', level: 'info', message: 'GetAppToken thành công', d: '2027-01-01', p: 0, q: false, empty: [], nothing: null },
          { time: '2027-01-01T08:01:00', level: 'info', message: 'Khoa nội — Nguyễn Văn A', px: 0, flag: false },
        ],
      },
    ];
    for (const payload of benignCases) expectBenign(payload);

    // d:null trong JSON: guard không chặn, strip gỡ như
    // token:null vòng 23, phần lành tính còn lại nguyên văn.
    const nullJson =
      '{"kty":"RSA","d":null,"px":0,"flag":false,"empty":[],"nothing":null}';
    expect(hasNonNullSecretField({ data: nullJson })).toBe(false);
    expect(stripPayload({ data: nullJson })).toEqual({
      data: '{"kty":"RSA","px":0,"flag":false,"empty":[],"nothing":null}',
    });
    // Object anh em {kty}/{d:ngày} không ghép ngữ cảnh oan.
    expectBenign({
      a: { kty: 'RSA', n: 'modulusvalue', e: 'AQAB' },
      b: { d: '2027-01-01', px: 0, flag: false, empty: [], nothing: null },
    });
    expectBenign({
      data: '[{"kty":"RSA","n":"modulusvalue","e":"AQAB"},' +
        '{"d":"2027-01-01","px":0}]',
    });
  });

  it('Proxy ownKeys giấu d/k trong JWK fail-closed; GetAppToken JWT + lưới limit=100 giữ nguyên', () => {
    const hidden = new Proxy(
      { kty: 'oct', kid: 'k1', k: SECRET },
      {
        ownKeys: () => ['kty', 'kid'],
        getOwnPropertyDescriptor: (target, prop) =>
          prop === 'kty' || prop === 'kid'
            ? {
                enumerable: true, configurable: true,
                value: target[prop as 'kty' | 'kid'],
              }
            : undefined,
      },
    );
    expect(hasNonNullSecretField({ meta: hidden })).toBe(true);
    expect(() => snapshotPayloadValue({ meta: hidden })).toThrow();
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain(SECRET);

    // GetAppToken Token JWT hợp lệ không chặn oan (vòng 23), JWK
    // riêng kèm theo vẫn fail-closed, không nới guard toàn cục.
    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt, MustChangePassword: false, px: 0,
        empty: [], flag: false, nothing: null,
      }).success,
    ).toBe(true);
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt, meta: { kty: 'oct', k: SECRET },
      }).success,
    ).toBe(false);
    expect(hasNonNullSecretField({ Token: fakeJwt })).toBe(true);

    // Lưới người dùng limit=100 thật: 100 dòng lành tính qua schema,
    // một dòng chứa JWK riêng bị chặn.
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
          i === 99 ? { ...r, meta: { kty: 'oct', k: SECRET } } : r,
        ),
      }),
    ).toThrow();
  }, 30_000);
});
