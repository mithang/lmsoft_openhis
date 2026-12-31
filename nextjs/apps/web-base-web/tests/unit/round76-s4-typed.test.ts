import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  SysModuleRowSchema,
  resolveMustChangePasswordFlagWith,
} from '@/lib/baseapi';
import {
  BasePagedSchema,
  baseAckError,
  parseBaseEnvelope,
} from '@/lib/base-api';
import { ChargeCategorySchema } from '@/lib/manage-api';
import { NationSchema, catalogOk, filterByOrg } from '@/lib/catalog';
import { stripEnvelopeKeys } from '@/lib/envelope-strip';
import { readJsonBody } from '@/lib/json-body';

/**
 * Vòng 76 S4 web-base-web — lỗ fail-open còn lại sau vòng
 * 64–75, cùng một gốc: gấp khóa bí mật/điều khiển mới bỏ dấu
 * tổ hợp + dấu phân cách, chưa gấp chữ số thay chữ (leet:
 * t0ken/passw0rd/s3cret/ap1key/c00kie/sess10nId) và chưa có
 * họ pin/mfa/2fa/authenticator/hmac/recovery-code/chữ ký số/
 * mã bảo mật/khóa bí mật tiếng Việt/license-key/magic-link;
 * pwd chỉ xét hậu tố (pwdHash lọt), otp chỉ ở biên tên
 * (userOtpCode lọt). Trùng khóa chỉ xét chuẩn hóa vòng 74 nên
 * {total:1, tótal:999}/{total:1, t0tal:999} hai tổng mơ hồ vẫn
 * qua bốn client, envelope-strip và body JSON. Nhận diện khóa
 * điều khiển (envelope code/data/httpStatus/busData, dự trữ
 * catalogOk, org filterByOrg, cờ must-change, message ack)
 * cũng chỉ theo chuẩn hóa vòng 74 nên códe=40004 cạnh
 * code=10000, extra tótal/t0tal, dòng órganizeId của cơ sở
 * khác, mustChangePassw0rd=true và mess4ge lỗi đều bị bỏ qua
 * lặng thành thành công/rỗng/phiên không hạn chế giả. Paged
 * còn nhận page > total mà vẫn có dòng (trang vượt cuối có dữ
 * liệu là tổng/trang giả).
 * Nay gấp leet trong dạng gấp bí mật, bổ sung họ bí mật trên,
 * trùng gấp dấu/leet chỉ khi một phía ASCII gốc (bàn/bán là
 * hai khóa map tiếng Việt thật, giữ nguyên), khóa điều khiển
 * nhận diện theo dạng gấp đầy đủ, page > total có dòng fail.
 * []/0/null thật, pinyin/shippingCode/footprint/
 * secretaryName/mustChangePassword/tokenType, trùng
 * hoa-thường cùng giá trị và trang vượt cuối rỗng giữ nguyên.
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

const secretKeys = [
  't0ken',
  'passw0rd',
  's3cret',
  'ap1key',
  'c00kie',
  'sess10nId',
  'pwdHash',
  'userOtpCode',
  'pinCode',
  'userPin',
  'mfaCode',
  'user2fa',
  'twoFactorCode',
  'authenticatorCode',
  'hmacValue',
  'recoveryCode',
  'backupCode',
  'securityAnswer',
  'chuKySo',
  'maBaoMat',
  'khoaBiMat',
  'khoaRieng',
  'maXacNhan',
  'licenseKey',
  'activationCode',
  'magicLink',
  'resetLink',
  'kerberosTicket',
  'samlAssertion',
];

describe('vòng 76 S4 khóa bí mật leet/họ mới fail-closed', () => {
  it('bốn client chốt, envelope-strip cắt, null thật giữ', () => {
    for (const key of secretKeys) {
      const extra = { [key]: 'x' };
      expect(
        SysModuleRowSchema.safeParse({ id: '1', name: 'Menu', zt: '1', ...extra })
          .success,
        key,
      ).toBe(false);
      expect(ChargeCategorySchema.safeParse({ ...extra }).success, key).toBe(false);
      expect(NationSchema.safeParse({ ...nationRow, ...extra }).success, key).toBe(
        false,
      );
      expect(
        () =>
          parseBaseEnvelope({ code: 10000, data: { ...extra } }, z.object({}).passthrough()),
        key,
      ).toThrow();
      expect(stripEnvelopeKeys({ ...extra, name: 'a' }), key).toEqual({ name: 'a' });
      // Bí mật null/thiếu là thật như chính sách vòng 64–75.
      expect(
        SysModuleRowSchema.safeParse({ id: '1', name: 'Menu', zt: '1', [key]: null })
          .success,
        `${key}=null`,
      ).toBe(true);
    }
  });

  it('trường thật pinyin/shipping/secretary/cờ và []/0/null giữ nguyên', () => {
    const legit = {
      pinyin: 'menu',
      shippingCode: 'GH1',
      footprint: 'x',
      secretaryName: 'An',
      mustChangePassword: false,
      tokenType: 'Bearer',
      keep: 0,
      none: null,
      empty: [] as unknown[],
    };
    expect(
      SysModuleRowSchema.safeParse({ id: '1', name: 'Menu', zt: '1', ...legit }).success,
    ).toBe(true);
    expect(ChargeCategorySchema.safeParse({ ...legit }).success).toBe(true);
    expect(NationSchema.safeParse({ ...nationRow, ...legit }).success).toBe(true);
    // Password thật của CheckPwd không bị cắt ở envelope-strip.
    expect(stripEnvelopeKeys({ Password: 'md5', mustChangePassword: true })).toEqual({
      Password: 'md5',
      mustChangePassword: true,
    });
  });
});

describe('vòng 76 S4 trùng gấp dấu/leet lệch giá trị fail-closed', () => {
  it('total/tótal, total/t0tal, cafe/café qua bốn client/strip/body đều chốt', async () => {
    const dupes: Array<Record<string, unknown>> = [
      { total: 1, 'tótal': 999 },
      { total: 1, t0tal: 999 },
      { cafe: 1, 'café': 2 },
      { records: 1, rec0rds: 999 },
    ];
    for (const dupe of dupes) {
      expect(
        SysModuleRowSchema.safeParse({ id: '1', name: 'Menu', zt: '1', ...dupe })
          .success,
        Object.keys(dupe).join('/'),
      ).toBe(false);
      expect(ChargeCategorySchema.safeParse({ ...dupe }).success).toBe(false);
      expect(NationSchema.safeParse({ ...nationRow, ...dupe }).success).toBe(false);
      expect(() =>
        parseBaseEnvelope({ code: 10000, data: { ...dupe } }, z.object({}).passthrough()),
      ).toThrow();
      expect(() => stripEnvelopeKeys({ ...dupe })).toThrow(TypeError);
    }
    const body = '{"total":1,"tótal":999}';
    const req = {
      headers: new Headers({ 'content-length': String(body.length) }),
      body: new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(body));
          controller.close();
        },
      }),
    };
    await expect(readJsonBody(req, 1024)).resolves.toEqual({
      ok: false,
      reason: 'invalid',
    });
  });

  it('bàn/bán hai khóa tiếng Việt thật và trùng hoa-thường cùng giá trị giữ', () => {
    const keep = { 'bàn': 1, 'bán': 2, userId: '1', UserId: '1', keep: 0, Keep: 0 };
    expect(
      SysModuleRowSchema.safeParse({ id: '1', name: 'Menu', zt: '1', ...keep }).success,
    ).toBe(true);
    expect(stripEnvelopeKeys({ 'bàn': 1, 'bán': 2 })).toEqual({ 'bàn': 1, 'bán': 2 });
  });
});

describe('vòng 76 S4 khóa điều khiển gấp dấu/leet không che lỗi', () => {
  const rowsSchema = z.array(z.unknown());

  it('códe/c0de/httpSt4tus/busD4ta lỗi cạnh thành công đều ném', () => {
    expect(() =>
      parseBaseEnvelope({ code: 10000, 'códe': 40004, data: [] }, rowsSchema),
    ).toThrow();
    expect(() =>
      parseBaseEnvelope({ code: 10000, c0de: 40004, data: [] }, rowsSchema),
    ).toThrow();
    expect(() =>
      parseBaseEnvelope(
        { httpSt4tus: 500, busData: { code: 10000, data: [] } },
        rowsSchema,
      ),
    ).toThrow();
    expect(() =>
      parseBaseEnvelope(
        { busD4ta: { code: 40004, data: null }, code: 10000, data: [] },
        rowsSchema,
      ),
    ).toThrow();
    expect(parseBaseEnvelope({ code: 10000, data: [0, null] }, rowsSchema)).toEqual([
      0,
      null,
    ]);
    expect(
      parseBaseEnvelope({ busData: { code: 10000, data: [] } }, rowsSchema),
    ).toEqual([]);
  });

  it('catalogOk cắt extra tótal/t0tal/d4ta/0k, tổng thật giữ', async () => {
    const res = catalogOk([{ id: 1 }], 'GetsysNationList', {
      'tótal': 999,
      t0tal: 888,
      d4ta: [{ id: 2 }],
      '0k': false,
      note: 'giu',
    });
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.ok).toBe(true);
    expect(body.total).toBe(1);
    expect(body.data).toEqual([{ id: 1 }]);
    expect(body.note).toBe('giu');
    expect('tótal' in body).toBe(false);
    expect('t0tal' in body).toBe(false);
    expect('d4ta' in body).toBe(false);
    expect('0k' in body).toBe(false);
    const empty = (await catalogOk([], 'X').json()) as Record<string, unknown>;
    expect(empty.total).toBe(0);
    expect(empty.data).toEqual([]);
  });

  it('filterByOrg/cờ must-change/ack message nhận diện dạng gấp', async () => {
    const rows = [
      { 'órganizeId': 'org2' },
      { organize1d: 'org1' },
      {},
    ];
    expect(filterByOrg(rows, 'org1')).toEqual([rows[1], rows[2]]);
    expect(filterByOrg([], 'org1')).toEqual([]);
    await expect(
      resolveMustChangePasswordFlagWith({ userId: 'u1' }, async () => ({
        user1d: 'u1',
        mustChangePassw0rd: true,
      })),
    ).resolves.toBe(true);
    expect(
      baseAckError('ReportManagement_SubmitForm', {
        result: { message: '', mess4ge: 'Trùng mã' },
      }),
    ).toBe('Trùng mã');
    expect(
      baseAckError('ReportManagement_SubmitForm', { result: { message: '' } }),
    ).toBeNull();
  });
});

describe('vòng 76 S4 paged page vượt total có dòng là tổng giả', () => {
  const rows = (n: number) => Array.from({ length: n }, (_, i) => ({ a: i }));

  it('page > total mà rows không rỗng fail, trang vượt cuối rỗng giữ', () => {
    expect(
      BasePagedSchema.safeParse({ rows: rows(10), total: 1, page: 2, records: 10 })
        .success,
    ).toBe(false);
    expect(
      BasePagedSchema.safeParse({ rows: rows(1), total: 2, page: 3, records: 11 })
        .success,
    ).toBe(false);
    // Trang vượt cuối rỗng + records thật và rỗng 0/0 giữ nguyên.
    expect(
      BasePagedSchema.parse({ rows: [], total: 2, page: 3, records: 11 }),
    ).toEqual({ rows: [], total: 2, page: 3, records: 11 });
    expect(BasePagedSchema.parse({ rows: [], total: 0, page: 1, records: 0 })).toEqual({
      rows: [],
      total: 0,
      page: 1,
      records: 0,
    });
    expect(BasePagedSchema.parse({ rows: rows(10), total: 5, page: 1, records: 41 })).toEqual({
      rows: rows(10),
      total: 5,
      page: 1,
      records: 41,
    });
    expect(BasePagedSchema.parse([])).toEqual({ rows: [], total: 0, page: 1, records: 0 });
  });
});
