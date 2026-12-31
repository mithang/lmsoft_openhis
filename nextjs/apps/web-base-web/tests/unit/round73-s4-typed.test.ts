import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { SysModuleRowSchema } from '@/lib/baseapi';
import { buildBaseEnvelope, parseBaseEnvelope } from '@/lib/base-api';
import { ChargeCategorySchema } from '@/lib/manage-api';
import { NationSchema } from '@/lib/catalog';
import { stripEnvelopeKeys } from '@/lib/envelope-strip';
import { readJsonBody } from '@/lib/json-body';

/**
 * Vòng 73 S4 web-base-web — đồng bộ quét secret NFKC/Cf vòng
 * 72 sang các client còn lại. envelope-strip/json-body đã
 * chuẩn hóa NFKC + bỏ ký tự định dạng vô hình và xét họ bí
 * mật chứa trong tên khóa từ vòng 72, nhưng bốn client quét
 * response (baseapi/base-api/manage-api/catalog) còn chuẩn
 * hóa cũ (hạ hoa-thường + dấu phân cách ASCII, tiền tố/hậu
 * tố) nên khóa bí mật/prototype dạng toàn chiều/ô tròn/chữ
 * toán học, chèn zero-width/word joiner/gạch mềm, hoặc họ bí
 * mật nằm giữa tên (awsSecretAccessKey, userCredentials,
 * authCookieValue, userSession, userJwt, csrf,
 * connectionString, decryptionKey) vẫn lọt passthrough
 * non-null. Merge web-check vòng 72 còn làm rơi chính sách
 * NFKC/Cf của envelope-strip (lấy nguyên bản sửa lint từ
 * nhánh cũ) và json-body còn regex khoảng điều khiển bị
 * lint no-control-regex chặn. Nay cả sáu tệp cùng một chuẩn
 * hóa, quét mã ký tự trực tiếp không regex điều khiển;
 * khóa bí mật chỉ null/thiếu là thật, []/0/null thật,
 * secretaryName/sortKey/rowKey/tokenType/mustChangePassword
 * và token cấp ngoài đúng khóa canonical giữ nguyên.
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
  { 'ａｃｃｅｓｓＴｏｋｅｎ': 'x' },
  { 'ⓣⓞⓚⓔⓝ': 'x' },
  { '𝐭𝐨𝐤𝐞𝐧': 'x' },
  { 'to\u200bken': 'x' },
  { 'access\u2060Token': 'x' },
  { '\u00adsecret': 'x' },
  { '＿＿ｐｒｏｔｏ＿＿': { polluted: 1 } },
  { awsSecretAccessKey: 'x' },
  { userCredentials: 'x' },
  { authCookieValue: 'x' },
  { userSession: 'x' },
  { userJwt: 'x' },
  { csrf: 'x' },
  { connectionString: 'x' },
  { decryptionKey: 'x' },
  { secretaryToken: 'x' },
  { nested: [{ 'ｔｏｋｅｎ': 'x' }] },
];

describe('vòng 73 S4 quét secret NFKC/Cf bốn client response', () => {
  it('khóa bí mật/prototype tương thích/vô hình/giữa tên fail ở baseapi/manage/catalog', () => {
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
    }
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('base-api: khóa tương thích/vô hình fail, token canonical cấp ngoài giữ nguyên', () => {
    for (const bad of badKeys) {
      expect(() =>
        parseBaseEnvelope({ code: 10000, data: { ...bad } }, z.object({}).passthrough()),
      ).toThrow();
    }
    expect(
      parseBaseEnvelope(
        { code: 10000, data: { token: 'abc', keep: 0, none: null, empty: [] } },
        z.object({}).passthrough(),
      ),
    ).toEqual({ token: 'abc', keep: 0, none: null, empty: [] });
  });

  it('khóa bí mật null và trường thật secretary/sortKey/tokenType giữ nguyên', () => {
    const keep = {
      'ｔｏｋｅｎ': null,
      secretaryName: 'Thư ký',
      sortKey: 'px',
      rowKey: 'r1',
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
    expect(
      parseBaseEnvelope(
        { code: 10000, data: { ...keep } },
        z.object({}).passthrough(),
      ),
    ).toEqual(keep);
  });

  it('buildBaseEnvelope cắt khóa envelope/prototype dạng tương thích/vô hình', () => {
    const env = buildBaseEnvelope(
      {
        'ｔｏｋｅｎ': 'x',
        'to\u200bken': 'x',
        'ｏｒｇａｎｉｚｅＩｄ': 'org-gia',
        '＿＿ｐｒｏｔｏ＿＿': { polluted: 1 },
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
    expect(env.page).toBe(0);
    expect(env.none).toBeNull();
    expect(env.empty).toEqual([]);
    expect('ｔｏｋｅｎ' in env).toBe(false);
    expect('to\u200bken' in env).toBe(false);
    expect('ｏｒｇａｎｉｚｅＩｄ' in env).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});

describe('vòng 73 S4 envelope-strip/json-body khôi phục NFKC/Cf không regex điều khiển', () => {
  it('envelope-strip cắt khóa tương thích/giữa tên, khóa Cf/C1 ném, trường thật giữ', () => {
    expect(
      stripEnvelopeKeys({
        'ａｃｃｅｓｓＴｏｋｅｎ': 'x',
        'to\u200bken': 'x',
        awsSecretAccessKey: 'x',
        userCredentials: 'x',
        secretaryName: 'Thư ký',
        sortKey: 'px',
        keep: 0,
        none: null,
        empty: [] as unknown[],
      }),
    ).toEqual({
      secretaryName: 'Thư ký',
      sortKey: 'px',
      keep: 0,
      none: null,
      empty: [],
    });
    for (const bad of [{ 'na\u200bme': 1 }, { 'na\u0085me': 1 }, { 'ｎａｍｅ': 1, name: 2 }]) {
      expect(() => stripEnvelopeKeys(bad)).toThrow(TypeError);
    }
  });

  it('json-body khóa Cf/C1 invalid, []/0/null thật qua', async () => {
    const enc = (s: string) => new TextEncoder().encode(s);
    const req = (text: string) => ({
      headers: new Headers(),
      body: new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(enc(text));
          controller.close();
        },
      }),
    });
    await expect(readJsonBody(req('{"na\\u200bme":1}'), 1024)).resolves.toEqual({
      ok: false,
      reason: 'invalid',
    });
    await expect(readJsonBody(req('{"na\\u0085me":1}'), 1024)).resolves.toEqual({
      ok: false,
      reason: 'invalid',
    });
    await expect(
      readJsonBody(req('{"a":0,"b":null,"c":[]}'), 1024),
    ).resolves.toEqual({ ok: true, value: { a: 0, b: null, c: [] } });
  });

  it('nguồn sáu tệp không còn regex khoảng điều khiển hay eslint-disable', () => {
    const lib = join(__dirname, '..', '..', 'src', 'lib');
    for (const file of [
      'baseapi.ts',
      'base-api.ts',
      'manage-api.ts',
      'catalog.ts',
      'envelope-strip.ts',
      'json-body.ts',
    ]) {
      const source = readFileSync(join(lib, file), 'utf8');
      expect(source, file).not.toContain('eslint-disable');
      expect(source, file).not.toContain('\\u0000-\\u001f');
      expect(source, file).not.toContain('\\u007f-\\u009f');
    }
  });
});
