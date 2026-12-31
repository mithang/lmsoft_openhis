import { describe, expect, it } from 'vitest';
import { SysUserVORowsSchema } from '@/lib/baseapi';
import { objectRows } from '@/lib/code-match';
import { AppTokenSchema } from '@/lib/manage-api';
import { QcItemSchema } from '@/lib/mrqc-api';
import { ssoAdminGridState } from '@/lib/sso-admin-grid';
import { stripPayload } from '@/lib/strip-payload';
import { heldRolesOf, parseHeldRoles } from '@/lib/user-roles';

/**
 * mrqc vòng 8 S4 — họ passthrough/secret-guard còn sót sau vòng 4-7:
 * (1) normalizeSecretKey chỉ NFKD + bỏ dấu + thường hóa + bỏ ký tự
 * không chữ-số: khóa bí mật biến thể leet (p4ssw0rd/p@ssword/
 * pa$$word/t0ken/s3cr3t/ap1key/c00kie/s3ssion/b34rer/hm4c/jw7),
 * small-caps (ᴘᴀssword/ᴛᴏᴋᴇɴ/sᴇᴄʀᴇᴛ — NFKD không phân rã) và
 * homoglyph Cyrillic/Greek nhìn giống Latin (pаssword/tοken/
 * сookie/ѕession/sеcret) không khớp SECRET_KEY_PARTS nên qua mọi
 * schema passthrough, stripPayload và validator client nguyên vẹn.
 * (2) validator thủ công user-roles (parseHeldRoles phía server,
 * heldRolesOf phía client) chưa guard: field bí mật non-null
 * cấp trên/dòng/lồng/chuỗi JSON bị drop thầm thành danh sách vai
 * trò thành công giả, trong khi code-match/sso-admin-grid đã
 * fail-closed từ vòng 7.
 * Sau: bí mật non-null mọi cấp/biến thể fail-closed (schema) /
 * bị strip (strip-payload) / null (validator); []/0/null/false
 * nghiệp vụ thật, bí mật null (kể cả khóa biến thể), extra lành
 * tính (publicKey/author/footprint/shipping/monkey/auth) và
 * tiếng Việt có dấu/emoji thật giữ nguyên.
 */
const user = {
  id: 'u1', topOrganizeId: 'o1', account: '000000',
  organizeId: null, organizeName: null, gh: 'BS01',
  name: 'Nguyễn Văn A 🏥', departmentCode: 'KS01',
  departmentName: 'Kiểm soát chất lượng', zt: '1',
  languageType: null, locked: false,
  userPassword: null, userSecretkey: null,
};
// Khóa biến thể: leet / small-caps / homoglyph Cyrillic-Greek.
const variantKeys = [
  'p4ssw0rd', 'p@ssword', 'pa$$word', 'passw0rd', 't0ken', 's3cr3t',
  'ap1key', 'c00kie', 's3ssionId', 'b34rer', 'hm4c', 'jw7',
  'cr3dential', 'pr1vateKey', 'auth0rization',
  'ᴘᴀssword', 'ᴛᴏᴋᴇɴ', 'sᴇᴄʀᴇᴛ',
  'pаssword', 'tοken', 'сookie', 'ѕession', 'sеcret', 'аpiKey',
  'pαssword', 'рassword',
];

describe('mrqc r8 s4 — khóa bí mật biến thể fold/leet/small-caps/homoglyph', () => {
  it('schema passthrough: biến thể non-null mọi cấp fail, null/lành tính giữ', () => {
    expect(SysUserVORowsSchema.parse([])).toEqual([]);
    expect(SysUserVORowsSchema.parse([user])[0]).toMatchObject({
      name: 'Nguyễn Văn A 🏥', locked: false, userPassword: null,
    });
    for (const key of variantKeys) {
      expect(
        SysUserVORowsSchema.safeParse([{ ...user, [key]: 'x' }]).success,
        `user ${key}`,
      ).toBe(false);
      expect(
        SysUserVORowsSchema.safeParse([{ ...user, [key]: null }]).success,
        `user ${key} null`,
      ).toBe(true);
      expect(
        QcItemSchema.safeParse({ Id: 1, Name: 'Hạng mục 🏥', meta: { [key]: '' } }).success,
        `qc lồng ${key}`,
      ).toBe(false);
    }
    // Chuỗi JSON lồng chứa khóa biến thể cũng fail.
    expect(
      SysUserVORowsSchema.safeParse([{ ...user, note: '{"t0ken":"x"}' }]).success,
    ).toBe(false);
    // Token cấp trên cùng hợp lệ duy nhất; biến thể bí mật lạ vẫn chặn.
    expect(AppTokenSchema.safeParse({ Token: 'abc.def' }).success).toBe(true);
    expect(AppTokenSchema.safeParse({ Token: 'abc.def', p4ssword: 'x' }).success).toBe(false);
    // Extra lành tính + []/0/false giữ nguyên.
    const benign = { publicKey: 'pub', author: 'Tác giả', footprint: 0, shipping: false, monkey: [], auth: 'nội bộ' };
    expect(SysUserVORowsSchema.safeParse([{ ...user, ...benign }]).success).toBe(true);
  });

  it('stripPayload + validator client: biến thể bị strip/null, dữ liệu thật giữ', () => {
    const payload: Record<string, unknown> = {
      keep: 'Bệnh viện 🏥', zero: 0, flag: false, empty: [], nothing: null,
      publicKey: 'pub', author: 'Tác giả', footprint: 0, shipping: false, monkey: [],
      meta: { note: 'giữ 🏥' },
      content: '{"p4ssw0rd":"x","xm":"Nguyễn Văn A"}',
    };
    for (const key of variantKeys) payload[key] = 'x';
    (payload.meta as Record<string, unknown>).t0ken = 'x';
    const out = stripPayload(payload) as Record<string, unknown>;
    for (const key of variantKeys) expect(out, key).not.toHaveProperty(key);
    expect(out.meta).toEqual({ note: 'giữ 🏥' });
    expect(JSON.parse(out.content as string)).toEqual({ xm: 'Nguyễn Văn A' });
    expect(out).toMatchObject({
      keep: 'Bệnh viện 🏥', zero: 0, flag: false, empty: [], nothing: null,
      publicKey: 'pub', author: 'Tác giả', footprint: 0, shipping: false, monkey: [],
    });

    expect(objectRows([])).toEqual([]);
    const rows = [{ id: '1', name: 'Hồ sơ bệnh án 🏥', score: 0, flag: false, extra: [], p4ssword: null }];
    expect(objectRows(rows)).toEqual(rows);
    for (const key of variantKeys) {
      expect(objectRows([{ id: '1', [key]: 'x' }]), `objectRows ${key}`).toBeNull();
    }
    const grid = { rows: [{ id: 'r1', name: 'Quản trị 🏥', px: 0 }], total: 1, page: 1, records: 1 };
    expect(ssoAdminGridState(grid)).toEqual(grid);
    expect(ssoAdminGridState({ rows: [], total: 0, page: 1, records: 0 }))
      .toEqual({ rows: [], total: 0, page: 1, records: 0 });
    for (const key of variantKeys) {
      expect(
        ssoAdminGridState({ ...grid, rows: [{ id: 'r1', [key]: 'x' }] }),
        `grid ${key}`,
      ).toBeNull();
    }
  });
});

describe('mrqc r8 s4 — user-roles không drop thầm field bí mật', () => {
  const held = [{ id: 'r1', text: 'Quản trị 🏥', code: 'QT', checkstate: 1, selected: true }];

  it('dữ liệu thật + [] + bí mật null giữ nguyên', () => {
    expect(parseHeldRoles([])).toEqual([]);
    expect(parseHeldRoles(held)).toEqual([{ id: 'r1', name: 'Quản trị 🏥', code: 'QT' }]);
    expect(parseHeldRoles([{ ...held[0], apiKey: null, p4ssword: null }]))
      .toEqual([{ id: 'r1', name: 'Quản trị 🏥', code: 'QT' }]);
    expect(parseHeldRoles({ rows: held })).toEqual([{ id: 'r1', name: 'Quản trị 🏥', code: 'QT' }]);
    expect(heldRolesOf([], 0)).toEqual([]);
    expect(heldRolesOf([{ id: 'r1', name: 'Quản trị 🏥', code: null }], 1))
      .toEqual([{ id: 'r1', name: 'Quản trị 🏥', code: null }]);
    expect(heldRolesOf([{ id: 'r1', name: 'Quản trị 🏥', code: 'QT', apiKey: null }], 1))
      .toEqual([{ id: 'r1', name: 'Quản trị 🏥', code: 'QT' }]);
  });

  it('bí mật non-null cấp trên/dòng/lồng/chuỗi JSON -> null, không vai trò giả', () => {
    for (const bad of [
      [{ ...held[0], apiKey: 'k' }],
      [{ ...held[0], p4ssword: 'x' }],
      [{ ...held[0], meta: { sessionId: 's' } }],
      [{ ...held[0], note: '{"t0ken":"x"}' }],
      [{ id: 'r2', text: 'Không giữ', checkstate: 0, selected: false, apiKey: 'k' }, ...held],
    ]) {
      expect(parseHeldRoles(bad), JSON.stringify(bad)).toBeNull();
    }
    expect(parseHeldRoles({ rows: held, apiKey: 'k' })).toBeNull();
    expect(parseHeldRoles({ rows: held, t0ken: 'x' })).toBeNull();
    for (const bad of [
      [{ id: 'r1', name: 'Quản trị', code: 'QT', apiKey: 'k' }],
      [{ id: 'r1', name: 'Quản trị', code: 'QT', meta: { cookie: 'c' } }],
      [{ id: 'r1', name: 'Quản trị', code: 'QT', note: '{"jwt":"x"}' }],
    ]) {
      expect(heldRolesOf(bad, 1), JSON.stringify(bad)).toBeNull();
    }
  });
});
