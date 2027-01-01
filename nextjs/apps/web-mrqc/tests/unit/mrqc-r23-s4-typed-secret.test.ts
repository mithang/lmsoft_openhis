import { describe, expect, it } from 'vitest';
import { AppTokenSchema } from '@/lib/manage-api';
import { GetTokenDataSchema } from '@/lib/mrqc-api';
import { hasNonNullSecretField, snapshotPayloadValue, stripPayload } from '@/lib/strip-payload';
import { SysUserPageDataSchema } from '@/lib/users';

/**
 * mrqc vòng 23 S4 — họ tên credential "exact" (otp/pin/csrf/xsrf/
 * totp/mfa/salt/nonce/matKhau) vòng 21 chỉ nhận diện trong container
 * văn bản cấu trúc (XML/YAML/query...) và probe container vòng 17,
 * nhưng khóa object/JSON thường cùng tên lại không khớp mảnh
 * SECRET_KEY_PARTS nào (pin/otp là mảnh ngắn, không đưa vào substring
 * được vì shipping/hotpot/opinion lành tính) nên qua guard/strip/
 * schema passthrough nguyên vẹn. Nay nhận diện theo segment
 * camel/snake + tiền/hậu tố credential đã biết (otpCode/pincode/
 * userPin/saltValue/matKhauMoi...), hậu tố metadata lành tính
 * (pinLength/mfaEnabled/otpCount) và []/0/null/false giữ nguyên.
 */
const SECRET = 'SECRETVAL';

const b64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64');
function xorMultiBytes(bytes: Uint8Array, key: readonly number[]): Uint8Array {
  return Uint8Array.from(bytes, (byte, i) => byte ^ key[i % key.length]);
}

describe('mrqc r23 s4 — tên credential exact otp/pin/csrf/matKhau ở object/JSON thường', () => {
  it('khóa exact + compound camel/snake/lowercase lồng mọi cấp bị chặn/strip, lành tính giữ nguyên', () => {
    const secretKeys = [
      'otp', 'otpCode', 'otpcode', 'OTPCode', 'otp_code', 'myOtp',
      'pin', 'pinCode', 'pincode', 'userPin', 'userpin', 'pin_code',
      'csrf', 'csrfValue', 'xsrf', 'xsrfvalue',
      'totp', 'totpCode', 'mfa', 'mfacode',
      'salt', 'saltValue', 'saltvalue', 'nonce', 'nonceValue',
      'matKhau', 'mat_khau', 'matkhaumoi', 'matKhauCu',
      '0tp', 'p1n', 'c5rf',
    ];
    for (const key of secretKeys) {
      const payload = { [key]: SECRET, px: 0, empty: [], flag: false, nothing: null };
      expect(hasNonNullSecretField(payload), key).toBe(true);
      expect(stripPayload(payload), key).toEqual({
        px: 0, empty: [], flag: false, nothing: null,
      });
      // Preserve tường minh cũng không giữ được credential.
      expect(stripPayload(payload, [key]), key).not.toHaveProperty(key);
    }
    // Lồng trong object/mảng.
    expect(hasNonNullSecretField({ user: { otp: '123456', px: 0 } })).toBe(true);
    expect(hasNonNullSecretField({ rows: [{ pin: '1234' }] })).toBe(true);
    expect(stripPayload({ rows: [{ pin: '1234', px: 0 }] })).toEqual({
      rows: [{ px: 0 }],
    });

    // Như token: otp:null không chặn oan; 0/false/[] dưới khóa
    // credential vẫn fail-closed, []/0/null/false nghiệp vụ ở
    // khóa lành tính giữ nguyên (benign dưới đây + vòng lặp trên).
    expect(hasNonNullSecretField({ otp: null, px: 0 })).toBe(false);
    for (const value of [[], 0, false]) {
      expect(hasNonNullSecretField({ otp: value, px: 0 })).toBe(true);
    }
    // Tên lành tính chứa mảnh ngắn + metadata hậu tố lành tính giữ nguyên văn.
    const benign = {
      shipping: false,
      opinion: 'Ý kiến',
      hotpot: 'Lẩu',
      pinyin: 'pīn yīn',
      saltwater: 'Nước muối',
      pinLength: 6,
      mfaEnabled: true,
      csrfEnabled: true,
      otpCount: 3,
      px: 0,
      empty: [],
      flag: false,
      nothing: null,
    };
    expect(hasNonNullSecretField(benign)).toBe(false);
    expect(stripPayload(benign)).toEqual(benign);
  });

  it('chuỗi JSON/loose/khóa trùng/khóa mã hóa chứa otp/matKhau bị chặn, JSON lành tính không chặn oan', () => {
    const secretTexts = [
      '{"otp":"123456","px":0}',
      '{"matKhau":"SECRETVAL"}',
      "{'pinCode':'1234'}",
      '{"otp":"123456","otp":null}',
      // Khóa mã hóa: base64(otp)=b3Rw, hex(otp), rot13(otp)=bgc.
      '{"b3Rw":"123456"}',
      '{"6f7470":"123456"}',
      '{"bgc":"123456"}',
    ];
    for (const data of secretTexts) {
      expect(hasNonNullSecretField({ data }), data).toBe(true);
      expect(JSON.stringify(stripPayload({ data })), data).not.toContain('123456');
      expect(JSON.stringify(stripPayload({ data })), data).not.toContain(SECRET);
    }
    const benignJson = '{"otp":null,"pinLength":6,"px":0,"flag":false,"empty":[],"nothing":null}';
    expect(hasNonNullSecretField({ data: benignJson })).toBe(false);
    // Strip gỡ khóa credential kể cả null (như token:null vòng 22),
    // phần lành tính còn lại nguyên văn.
    expect(stripPayload({ data: benignJson })).toEqual({
      data: '{"pinLength":6,"px":0,"flag":false,"empty":[],"nothing":null}',
    });
  });

  it('schema người dùng passthrough + Proxy ownKeys giấu otp fail-closed, dòng lành tính qua', () => {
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
    expect(
      SysUserPageDataSchema(0, 100).parse({ total: 1, rows: [row] }).rows,
    ).toHaveLength(1);
    expect(() =>
      SysUserPageDataSchema(0, 100).parse({
        total: 1,
        rows: [{ ...row, otpCode: '123456' }],
      }),
    ).toThrow();
    expect(() =>
      SysUserPageDataSchema(0, 100).parse({
        total: 1,
        rows: [{ ...row, matKhau: SECRET }],
      }),
    ).toThrow();

    // ownKeys giấu khóa otp: get vẫn lộ khi consumer đọc theo tên.
    const hidden = new Proxy(
      { px: 0, otp: '123456' },
      {
        ownKeys: () => ['px'],
        getOwnPropertyDescriptor: (target, prop) =>
          prop === 'px'
            ? { enumerable: true, configurable: true, value: target.px }
            : undefined,
      },
    );
    expect(hasNonNullSecretField({ meta: hidden })).toBe(true);
    expect(() => snapshotPayloadValue({ meta: hidden })).toThrow();
    expect(JSON.stringify(stripPayload({ meta: hidden }))).not.toContain('123456');
  });

  it('JSON otp XOR khóa lặp + YAML otpCode bị chặn, bản lành tính XOR không chặn oan', () => {
    const secretJson = '{"otp":"123456","px":0}';
    const wrapped = b64(
      xorMultiBytes(new TextEncoder().encode(secretJson), [0x5a, 0x11]),
    );
    expect(hasNonNullSecretField({ data: wrapped })).toBe(true);
    expect(JSON.stringify(stripPayload({ data: wrapped }))).not.toContain('123456');

    const benignJson =
      '{"otp":null,"px":0,"flag":false,"empty":[],"nothing":null}';
    const benignWrapped = b64(
      xorMultiBytes(new TextEncoder().encode(benignJson), [0x5a, 0x11]),
    );
    expect(hasNonNullSecretField({ data: benignWrapped })).toBe(false);
    // Strip mã hóa lại bản đã gỡ otp:null; giải XOR kiểm chứng
    // phần lành tính []/0/null/false còn nguyên.
    const stripped = stripPayload({ data: benignWrapped }).data;
    const decoded = new TextDecoder().decode(
      xorMultiBytes(Buffer.from(stripped, 'base64'), [0x5a, 0x11]),
    );
    expect(JSON.parse(decoded)).toEqual({
      px: 0, flag: false, empty: [], nothing: null,
    });

    // Container cấu trúc compound (vòng 21 chỉ exact trần).
    const yaml = `otpCode: 123456\npx: 0\n`;
    expect(hasNonNullSecretField({ data: yaml })).toBe(true);
    expect(JSON.stringify(stripPayload({ data: yaml }))).not.toContain('123456');
    const benignYaml = `pinLength: 6\npx: 0\n`;
    expect(hasNonNullSecretField({ data: benignYaml })).toBe(false);
    expect(stripPayload({ data: benignYaml })).toEqual({ data: benignYaml });
  });

  it('GetAppToken/GetTokenData JWT thật dạng hợp lệ không bị chặn oan, bí mật khác vẫn fail-closed', () => {
    // Bằng chứng live vòng 23: staging.log 125 lần GetAppToken bị
    // guard báo field bí mật, cây bệnh án 502 — allowTopKeys bỏ
    // qua tên khóa Token nhưng giá trị JWT vẫn bị quét chuỗi
    // (nhận diện JWT vòng 21) nên token ứng dụng hợp lệ bị chặn;
    // test cũ chỉ dùng Token 'abc.def' không đúng dạng JWT.
    // JWT giả đúng cấu trúc, không phải giá trị bí mật thật.
    const b64url = (s: string) => Buffer.from(s).toString('base64url');
    const fakeJwt =
      `${b64url('{"alg":"HS256","typ":"JWT"}')}.` +
      `${b64url('{"aud":"API.Manage","exp":9999999999}')}.` +
      b64url('fake-signature-not-real');
    expect(AppTokenSchema.parse({ Token: fakeJwt }).Token).toBe(fakeJwt);
    // Shape thật JWTToken của vendor: {Token, MustChangePassword}.
    expect(
      AppTokenSchema.safeParse({
        Token: fakeJwt, MustChangePassword: false, px: 0,
        empty: [], flag: false, nothing: null,
      }).success,
    ).toBe(true);
    expect(
      AppTokenSchema.safeParse({ Token: fakeJwt, MustChangePassword: true })
        .success,
    ).toBe(true);
    expect(GetTokenDataSchema.parse({ token: fakeJwt }).token).toBe(fakeJwt);
    expect(hasNonNullSecretField({ Token: fakeJwt }, ['Token'])).toBe(false);

    // Không nới guard toàn cục: JWT ở payload nghiệp vụ, Token
    // không qua schema token, bí mật kèm theo/lồng dưới khóa
    // được phép dạng object vẫn fail-closed.
    expect(hasNonNullSecretField({ data: fakeJwt })).toBe(true);
    expect(hasNonNullSecretField({ Token: fakeJwt })).toBe(true);
    expect(
      AppTokenSchema.safeParse({ Token: fakeJwt, apiKey: SECRET }).success,
    ).toBe(false);
    expect(
      AppTokenSchema.safeParse({ Token: fakeJwt, meta: { token: SECRET } })
        .success,
    ).toBe(false);
    expect(
      hasNonNullSecretField(
        { Token: { apiKey: SECRET } },
        ['Token'],
      ),
    ).toBe(true);
    expect(stripPayload({ data: fakeJwt }).data).not.toContain(fakeJwt);
  });
});
