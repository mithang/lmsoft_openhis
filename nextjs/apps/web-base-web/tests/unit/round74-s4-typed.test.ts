import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { SysModuleRowSchema } from '@/lib/baseapi';
import { buildBaseEnvelope, parseBaseEnvelope } from '@/lib/base-api';
import { ChargeCategorySchema } from '@/lib/manage-api';
import { NationSchema } from '@/lib/catalog';
import { pageClientRows } from '@/lib/client-paging';
import { stripEnvelopeKeys } from '@/lib/envelope-strip';
import { hasUnsafeUpstreamJsonText, readJsonBody } from '@/lib/json-body';

/**
 * Vòng 74 S4 web-base-web — lỗ typed còn lại sau vòng 73:
 * chuẩn hóa NFKC/Cf chưa gấp ký tự đồng dạng Cyrillic/Hy Lạp
 * (tоken với о Cyrillic, pаssword), dấu tổ hợp chèn trong tên
 * khóa bí mật (tóken), dấu phân cách gạch chéo
 * (access/token, identity/sig) và họ bí mật
 * passphrase/passcode/otp/totp/mật khẩu tiếng Việt/privKey/
 * mnemonic nên khóa bí mật ngụy trang vẫn lọt passthrough
 * bốn client và đi nguyên văn qua envelope-strip. Quét
 * response cũng chưa chốt khóa trùng sau chuẩn hóa
 * ({user_name,userName}, ｎａｍｅ/name, nаme/name) trong khi
 * trùng chỉ khác hoa-thường (userId/UserId operator) là thật.
 * Văn bản upstream qua postBase chỉ quét trùng exact nên số
 * nguyên 9007199254740993 bị JSON.parse làm tròn thành
 * 9007199254740992 an toàn giả, 1e999/1e-999 và surrogate lẻ
 * không bị chốt tại văn bản. Mảng thưa khổng lồ trong trường
 * lạ làm quét response lặp theo length và sinh issue cho
 * từng lỗ thay vì chốt một lần theo số chỉ số thật.
 * Nay gấp đồng dạng cho chuẩn hóa khóa, xét họ bí mật trên
 * dạng gấp thêm dấu tổ hợp/gạch chéo, chốt trùng chuẩn hóa
 * (trừ trùng chỉ khác hoa-thường), quét văn bản upstream
 * thêm số nguyên mất chính xác/không hữu hạn/tràn dưới/
 * surrogate lẻ, và mảng thưa chốt theo đếm chỉ số.
 * []/0/null thật, secretaryName/sortKey/tokenType/
 * mustChangePassword/footprint (chứa otp giữa từ thường),
 * Password gửi CheckPwd, khóa map tiếng Việt khác dấu thanh
 * (bàn/bán) và userId/UserId giữ nguyên.
 */

const nationRow = {
  mzId: 0,
  mzCode: 'BOY',
  mzmc: null,
  py: null,
  zt: null,
  createTime: '2026-01-01 00:00:00',
  creatorCode: null,
  lastModifyTime: null,
  lastModifierCode: null,
};

const badKeys: Array<Record<string, unknown>> = [
  { 't\u043eken': 'x' },
  { 'p\u0430ssword': 'x' },
  { 'to\u0301ken': 'x' },
  { 'access/token': 'x' },
  { 'c\u043enstructor': { polluted: 1 } },
  { userPassphrase: 'x' },
  { userPasscode: 'x' },
  { otp: '123456' },
  { userOtp: '123456' },
  { otpCode: '123456' },
  { totp: '123456' },
  { matKhau: 'x' },
  { 'mậtKhẩu': 'x' },
  { privKey: 'x' },
  { mnemonicPhrase: 'x' },
  { nested: [{ 't\u043eken': 'x' }] },
];

describe('vòng 74 S4 khóa bí mật đồng dạng/dấu tổ hợp/gạch chéo/họ mới', () => {
  it('fail ở baseapi/manage/catalog/base-api, không ô nhiễm prototype', () => {
    for (const bad of badKeys) {
      expect(
        SysModuleRowSchema.safeParse({ id: '1', name: 'Menu', zt: '1', ...bad })
          .success,
        JSON.stringify(Object.keys(bad)),
      ).toBe(false);
      expect(ChargeCategorySchema.safeParse({ ...bad }).success).toBe(false);
      expect(NationSchema.safeParse({ ...nationRow, ...bad }).success).toBe(
        false,
      );
      expect(() =>
        parseBaseEnvelope(
          { code: 10000, data: { ...bad } },
          z.object({}).passthrough(),
        ),
      ).toThrow();
    }
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('envelope-strip cắt khóa ngụy trang, Password/footprint/[]/0/null giữ', () => {
    expect(
      stripEnvelopeKeys({
        't\u043eken': 'x',
        'p\u0430ssword': 'x',
        'to\u0301ken': 'x',
        'identity/sig': 'x',
        userPassphrase: 'x',
        otp: '123456',
        matKhau: 'x',
        Password: 'md5-that',
        footprint: 'dau-chan',
        secretaryName: 'Thư ký',
        keep: 0,
        none: null,
        empty: [] as unknown[],
      }),
    ).toEqual({
      Password: 'md5-that',
      footprint: 'dau-chan',
      secretaryName: 'Thư ký',
      keep: 0,
      none: null,
      empty: [],
    });
  });

  it('buildBaseEnvelope cắt khóa envelope đồng dạng/dấu tổ hợp', () => {
    const env = buildBaseEnvelope(
      {
        'org\u0430nizeId': 'org-gia',
        'to\u0301ken': 'x',
        keyword: 'khoa',
        page: 0,
        none: null,
        empty: [],
      },
      'token-that',
      { userCode: '000000', userName: 'Quan tri' },
      'org-that',
      new Date('2026-01-01T00:00:00Z'),
      'Organize_GetGridJson',
    );
    expect(env.OrganizeId).toBe('org-that');
    expect(env.Token).toBe('token-that');
    expect(env.keyword).toBe('khoa');
    expect('org\u0430nizeId' in env).toBe(false);
    expect('to\u0301ken' in env).toBe(false);
  });

  it('trường thật footprint/tokenType/mustChangePassword giữ nguyên', () => {
    const keep = {
      footprint: 'dau-chan',
      hotpot: 'lau',
      secretaryName: 'Thư ký',
      sortKey: 'px',
      tokenType: 'base.api',
      mustChangePassword: false,
      keep: 0,
      none: null,
      empty: [] as unknown[],
    };
    expect(
      SysModuleRowSchema.safeParse({ id: '1', name: 'Menu', zt: '1', ...keep })
        .success,
    ).toBe(true);
    expect(ChargeCategorySchema.safeParse({ ...keep }).success).toBe(true);
    expect(NationSchema.safeParse({ ...nationRow, ...keep }).success).toBe(true);
  });
});

describe('vòng 74 S4 trùng khóa chuẩn hóa ở response/envelope/body', () => {
  it('trùng dấu phân cách/tương thích/đồng dạng fail, trùng hoa-thường thật qua', () => {
    const dupes: Array<Record<string, unknown>> = [
      { user_name: 'a', userName: 'b' },
      { 'ｎａｍｅ': 'a', name: 'b' },
      { 'n\u0430me': 'a', name: 'b' },
    ];
    for (const dupe of dupes) {
      expect(
        ChargeCategorySchema.safeParse({ ...dupe }).success,
        JSON.stringify(Object.keys(dupe)),
      ).toBe(false);
      expect(() =>
        parseBaseEnvelope(
          { code: 10000, data: { ...dupe } },
          z.object({}).passthrough(),
        ),
      ).toThrow();
    }
    // Operator thật trả cả userId/UserId cùng giá trị.
    expect(
      ChargeCategorySchema.safeParse({ userId: '1', UserId: '1', keep: 0 })
        .success,
    ).toBe(true);
  });

  it('envelope/body trùng đồng dạng chốt, khóa map khác dấu thanh giữ', async () => {
    expect(() =>
      stripEnvelopeKeys({ 'n\u0430me': 'a', name: 'b' }),
    ).toThrow(TypeError);
    expect(stripEnvelopeKeys({ 'bàn': 1, 'bán': 2 })).toEqual({
      'bàn': 1,
      'bán': 2,
    });
    const req = (text: string) => ({
      headers: new Headers(),
      body: new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(text));
          controller.close();
        },
      }),
    });
    await expect(
      readJsonBody(req('{"n\\u0430me":"a","name":"b"}'), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
    await expect(
      readJsonBody(req('{"bàn":1,"bán":2,"c":0,"d":null,"e":[]}'), 1024),
    ).resolves.toEqual({
      ok: true,
      value: { 'bàn': 1, 'bán': 2, c: 0, d: null, e: [] },
    });
  });
});

describe('vòng 74 S4 văn bản upstream số mất chính xác', () => {
  it('nguyên làm tròn/không hữu hạn/tràn dưới/surrogate lẻ/trùng exact chốt', () => {
    expect(hasUnsafeUpstreamJsonText('{"a":9007199254740993}')).toBe(true);
    expect(hasUnsafeUpstreamJsonText('{"a":1e999}')).toBe(true);
    expect(hasUnsafeUpstreamJsonText('{"a":1e-999}')).toBe(true);
    expect(hasUnsafeUpstreamJsonText('{"a":"\\ud800"}')).toBe(true);
    expect(hasUnsafeUpstreamJsonText('{"code":10000,"code":40004}')).toBe(true);
  });

  it('số exact/[]/0/null và userId/UserId thật qua', () => {
    expect(
      hasUnsafeUpstreamJsonText(
        '{"a":9007199254740992,"b":0,"c":null,"d":[],"userId":"1","UserId":"1"}',
      ),
    ).toBe(false);
    expect(hasUnsafeUpstreamJsonText('{"a":1.50,"b":15e-1}')).toBe(false);
  });
});

describe('vòng 74 S4 mảng thưa khổng lồ chốt theo đếm chỉ số', () => {
  it('quét response không lặp theo length sinh issue từng lỗ', () => {
    const sparse: unknown[] = new Array(1_000_000);
    sparse[0] = { keep: 0 };
    const start = Date.now();
    const result = ChargeCategorySchema.safeParse({ extra: sparse });
    expect(result.success).toBe(false);
    expect(Date.now() - start).toBeLessThan(1000);
  });

  it('envelope/client-paging mảng thưa ném, []/0/null thật giữ', () => {
    const sparse: unknown[] = new Array(1_000_000);
    sparse[0] = 0;
    expect(() => stripEnvelopeKeys({ extra: sparse })).toThrow(TypeError);
    expect(() => pageClientRows(sparse, 1, 20)).toThrow(TypeError);
    expect(pageClientRows([], 1, 20)).toEqual({ rows: [], total: 0 });
    expect(stripEnvelopeKeys({ a: [], b: 0, c: null })).toEqual({
      a: [],
      b: 0,
      c: null,
    });
  });
});
