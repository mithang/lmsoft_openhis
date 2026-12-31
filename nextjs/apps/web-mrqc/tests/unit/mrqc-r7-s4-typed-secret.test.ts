import { describe, expect, it } from 'vitest';
import {
  DrugFormulationUsageRowsSchema,
  DrugUsageRowsSchema,
  SysOrgVoRowsSchema,
  SysUserSvcPageSchema,
  SysUserVORowsSchema,
} from '@/lib/baseapi';
import { objectRows } from '@/lib/code-match';
import { ssoAdminGridState } from '@/lib/sso-admin-grid';
import { stripJsonString, stripPayload } from '@/lib/strip-payload';

/**
 * mrqc vòng 7 S4 — họ passthrough/secret-guard còn sót sau vòng 4-6:
 * (1) baseapi.ts giữ bản sao guard kiểm trên OUTPUT (superRefine)
 * trong khi secret-guard.ts (vòng 5) kiểm INPUT gốc bằng pipe:
 * field khai báo transform nullableStr/nullableBoolFlag/
 * nullableAnyInt của SysUserVO (name/gh/languageType/locked...),
 * SysOrgVo (name/code/zt...), DrugUsage (py/zt/px...) và
 * DrugFormulationUsage (jxCode/yfCode/zt) nuốt object/mảng chứa
 * bí mật lồng thành null trước khi guard output chạy, nên payload
 * lệch spec thành dòng hợp lệ giả thay vì fail-closed. Wrapper
 * trang svc cũng chỉ kiểm output.
 * (2) strip-payload.ts denylist credential là tập khớp tuyệt đối
 * hẹp (token/pwd/password/secret...) chưa đồng bộ vòng 5-6:
 * apiKey/authorization/cookie/sessionId/client_secret/privateKey/
 * credential/bearer/jwt/passphrase/hmac/signingKey/
 * encryptionKey/masterKey/authKey/accessKey và key Unicode
 * toàn-width/có dấu (ａｐｉＫｅｙ, pässword) qua strip nguyên vẹn
 * ở mọi cấp kể cả chuỗi JSON lồng — đường nào tới strip mà không
 * qua schema đã guard (parsed ContentData, payload đọc tương lai)
 * vẫn rò field bí mật ra browser.
 * (3) validator thuần phía client objectRows (code-match) và
 * ssoAdminGridState (sso-admin-grid) trả nguyên row passthrough:
 * field bí mật non-null trong dòng/cấp trên/lồng/chuỗi JSON vẫn
 * qua thành dữ liệu hợp lệ giả khi BFF/proxy lệch spec.
 * Sau: bí mật non-null mọi cấp fail-closed (schema) / bị strip
 * (strip-payload) / null (validator client); []/0/null/false
 * nghiệp vụ thật, bí mật null, extra lành tính (publicKey/author/
 * footprint/shipping/monkey) và tiếng Việt có dấu/emoji thật giữ.
 */
const user = {
  id: 'u1', topOrganizeId: 'o1', account: '000000',
  organizeId: null, organizeName: null, gh: 'BS01',
  name: 'Nguyễn Văn A 🏥', departmentCode: 'KS01',
  departmentName: 'Kiểm soát chất lượng', zt: '1',
  languageType: null, locked: false,
  userPassword: null, userSecretkey: null,
};
const org = {
  topOrganizeId: 'o1', organizeId: 'o1', code: 'BV01',
  name: 'Bệnh viện Đa khoa 🏥', parentId: null, gjjgdm: null, zt: '1',
};
const drugUsage = {
  yfId: '1', yfCode: '00001', yfmc: 'Sắc trước khi uống',
  py: null, px: 0, yplx: '1', createTime: null, creatorCode: null,
  lastModifyTime: null, lastModifierCode: null, zt: '1',
};
const drugFormulation = { jxCode: '01', yfCode: '008', zt: '1' };

describe('mrqc r7 s4 — baseapi guard kiểm input gốc như secret-guard', () => {
  it('dòng thật + []/0/null/false + tiếng Việt/emoji + bí mật null giữ nguyên', () => {
    expect(SysUserVORowsSchema.parse([])).toEqual([]);
    expect(SysUserVORowsSchema.parse([user])[0]).toMatchObject({
      name: 'Nguyễn Văn A 🏥', locked: false, userPassword: null,
    });
    expect(SysUserVORowsSchema.safeParse([{ ...user, apiKey: null }]).success).toBe(true);
    expect(SysOrgVoRowsSchema.parse([org])[0]).toMatchObject({ name: 'Bệnh viện Đa khoa 🏥' });
    expect(DrugUsageRowsSchema.parse([drugUsage])[0]).toMatchObject({ px: 0, yfmc: 'Sắc trước khi uống' });
    expect(DrugFormulationUsageRowsSchema.parse([drugFormulation])[0]).toMatchObject(drugFormulation);
    expect(SysUserSvcPageSchema(0, 1).parse({ total: 1, rows: [user] }).rows[0])
      .toMatchObject({ account: '000000', locked: false });
    expect(SysUserSvcPageSchema(0, 1).parse({ total: 0, rows: [] })).toEqual({ total: 0, rows: [] });
  });

  it('bí mật lồng trong field khai báo transform fail, không nuốt thành null', () => {
    const bad: Array<[string, () => boolean]> = [
      ['user.name object', () => SysUserVORowsSchema.safeParse([{ ...user, name: { apiKey: 'k' } }]).success],
      ['user.gh mảng', () => SysUserVORowsSchema.safeParse([{ ...user, gh: [{ sessionId: 's' }] }]).success],
      ['user.languageType', () => SysUserVORowsSchema.safeParse([{ ...user, languageType: { bearer: 'x' } }]).success],
      ['user.locked', () => SysUserVORowsSchema.safeParse([{ ...user, locked: { credential: 'x' } }]).success],
      ['user.zt chuỗi JSON', () => SysUserVORowsSchema.safeParse([{ ...user, zt: '{"jwt":"x"}' }]).success],
      ['org.name', () => SysOrgVoRowsSchema.safeParse([{ ...org, name: { cookie: 'c' } }]).success],
      ['org.code mảng', () => SysOrgVoRowsSchema.safeParse([{ ...org, code: [{ privateKey: [] }] }]).success],
      ['drug.py', () => DrugUsageRowsSchema.safeParse([{ ...drugUsage, py: { passphrase: '' } }]).success],
      ['drug.px', () => DrugUsageRowsSchema.safeParse([{ ...drugUsage, px: { hmac: 0 } }]).success],
      ['formulation.jxCode', () => DrugFormulationUsageRowsSchema.safeParse([{ ...drugFormulation, jxCode: { signingKey: 'x' } }]).success],
      ['formulation.zt toàn-width', () => DrugFormulationUsageRowsSchema.safeParse([{ ...drugFormulation, zt: { 'ａｐｉＫｅｙ': 'k' } }]).success],
      ['page row name', () => SysUserSvcPageSchema(0, 1).safeParse({ total: 1, rows: [{ ...user, name: { apiKey: 'k' } }] }).success],
      ['page top meta', () => SysUserSvcPageSchema(0, 1).safeParse({ total: 0, rows: [], meta: { authorization: 'Bearer x' } }).success],
    ];
    for (const [name, run] of bad) expect(run(), name).toBe(false);
  });
});

describe('mrqc r7 s4 — strip-payload đồng bộ denylist vòng 5-6', () => {
  it('strip field bí mật dạng mới mọi cấp + chuỗi JSON + Unicode, preserve không cứu', () => {
    const out = stripPayload(
      {
        apiKey: 'k', Authorization: 'Bearer x', cookie: 'c', sessionId: 's',
        client_secret: 'cs', privateKey: 'pk', credential: 'cr', bearer: 'b',
        jwt: 'j', passphrase: 'p', hmac: 'h', signingKey: 'sk',
        encryptionKey: 'ek', masterKey: 'mk', authKey: 'ak', accessKey: 'ack',
        'ａｐｉＫｅｙ': 'fw', pässword: 'pw',
        meta: { apiKey: 'k2', note: 'giữ 🏥' },
        list: [{ sessionId: 's2', count: 0 }],
        content: '{"apiKey":"k3","xm":"Nguyễn Văn A"}',
        keep: 'Bệnh viện 🏥', zero: 0, flag: false, empty: [], nothing: null,
        publicKey: 'pub', author: 'Tác giả', footprint: 0, shipping: false, monkey: [],
      },
      ['apiKey', 'sessionId'],
    ) as Record<string, unknown>;
    for (const key of [
      'apiKey', 'Authorization', 'cookie', 'sessionId', 'client_secret',
      'privateKey', 'credential', 'bearer', 'jwt', 'passphrase', 'hmac',
      'signingKey', 'encryptionKey', 'masterKey', 'authKey', 'accessKey',
      'ａｐｉＫｅｙ', 'pässword',
    ]) {
      expect(out, key).not.toHaveProperty(key);
    }
    expect(out.meta).toEqual({ note: 'giữ 🏥' });
    expect(out.list).toEqual([{ count: 0 }]);
    expect(JSON.parse(out.content as string)).toEqual({ xm: 'Nguyễn Văn A' });
    expect(out).toMatchObject({
      keep: 'Bệnh viện 🏥', zero: 0, flag: false, empty: [], nothing: null,
      publicKey: 'pub', author: 'Tác giả', footprint: 0, shipping: false, monkey: [],
    });
    expect(stripJsonString('{"sessionId":"s","fknr":"Nhắc 🏥"}', [], 'null'))
      .toBe('{"fknr":"Nhắc 🏥"}');
    // preserve kỹ thuật theo endpoint vẫn giữ như cũ.
    expect(stripPayload({ organizeId: 'o1', apiKey: 'k' }, ['organizeId']))
      .toEqual({ organizeId: 'o1' });
  });
});

describe('mrqc r7 s4 — validator client không passthrough field bí mật', () => {
  it('objectRows: bí mật non-null mọi cấp -> null, dữ liệu thật giữ', () => {
    expect(objectRows([])).toEqual([]);
    const rows = [{ id: '1', name: 'Hồ sơ bệnh án 🏥', score: 0, flag: false, extra: [], apiKey: null }];
    expect(objectRows(rows)).toEqual(rows);
    for (const bad of [
      [{ id: '1', apiKey: 'k' }],
      [{ id: '1', meta: { sessionId: 's' } }],
      [{ id: '1', content: '{"bearer":"x"}' }],
      [{ id: '1', 'ａｐｉＫｅｙ': 'k' }],
      [{ id: '1', name: { credential: 'x' } }],
    ]) {
      expect(objectRows(bad), JSON.stringify(bad)).toBeNull();
    }
  });

  it('ssoAdminGridState: bí mật non-null cấp trên/dòng -> null, lưới thật giữ', () => {
    const grid = {
      rows: [{ id: 'r1', name: 'Quản trị 🏥', px: 0, apiKey: null }],
      total: 1, page: 1, records: 1,
    };
    expect(ssoAdminGridState(grid)).toEqual(grid);
    expect(ssoAdminGridState({ rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
    for (const bad of [
      { ...grid, apiKey: 'k' },
      { ...grid, rows: [{ id: 'r1', sessionId: 's' }] },
      { ...grid, rows: [{ id: 'r1', meta: { cookie: 'c' } }] },
      { ...grid, rows: [{ id: 'r1', description: '{"jwt":"x"}' }] },
    ]) {
      expect(ssoAdminGridState(bad), JSON.stringify(bad)).toBeNull();
    }
  });
});
