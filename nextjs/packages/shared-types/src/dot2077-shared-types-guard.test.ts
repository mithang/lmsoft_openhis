import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { OperatorModelSchema, SysUserVSchema } from './auth.js';
import {
  BusResultSchema,
  JqGridPageSchema,
  OLPaginationSchema,
  PaginationSchema,
  RequestEnvelopeSchema,
} from './envelope.js';
import { MenuAuthRequestSchema, SysDepartmentSchema } from './org.js';

/**
 * dot-2077: helper naive còn sót ở shared-types (mẫu dot-2073/2074/2076).
 * Bool .NET thật + cờ vendor 1/0 giữ semantics; 'true'/'false'/
 * Infinity/NaN/số khác/object/mảng -> null (cờ nullable) hoặc false
 * (cờ quyền, fail-closed), không ném vỡ danh sách/envelope, không
 * đổi kiểu output dùng chung 11 portal + mobile.
 */
const BAD = ['true', 'false', Infinity, -Infinity, NaN, 2, -1, {}, [true], ['1']] as const;
const user = { id: 'u1', topOrganizeId: 'org1', account: '000000' };

describe('dot-2077 SysUserV locked (CheckPwd)', () => {
  it('bool thật + 1/0 số/chuỗi giữ semantics, null/thiếu giữ nguyên', () => {
    expect(SysUserVSchema.parse({ ...user, locked: true }).locked).toBe(true);
    expect(SysUserVSchema.parse({ ...user, locked: false }).locked).toBe(false);
    expect(SysUserVSchema.parse({ ...user, locked: 1 }).locked).toBe(true);
    expect(SysUserVSchema.parse({ ...user, locked: 0 }).locked).toBe(false);
    expect(SysUserVSchema.parse({ ...user, locked: '1' }).locked).toBe(true);
    expect(SysUserVSchema.parse({ ...user, locked: ' 0 ' }).locked).toBe(false);
    expect(SysUserVSchema.parse({ ...user, locked: null }).locked).toBeNull();
    const missing = SysUserVSchema.parse({ ...user });
    expect(missing.locked).toBeUndefined();
    expect('locked' in missing).toBe(false);
  });
  it('rác thành null, không vỡ parse danh tính', () => {
    for (const bad of BAD) {
      const parsed = SysUserVSchema.parse({ ...user, locked: bad });
      expect(parsed.locked).toBeNull();
      expect(parsed.account).toBe('000000');
    }
  });
  it('languageType/zt sai kiểu thành null, số hữu hạn thành chuỗi', () => {
    const parsed = SysUserVSchema.parse({ ...user, languageType: {}, zt: 1 });
    expect(parsed.languageType).toBeNull();
    expect(parsed.zt).toBe('1');
    expect(SysUserVSchema.parse({ ...user, zt: Infinity }).zt).toBeNull();
  });
});

describe('dot-2077 OperatorModel cờ quyền', () => {
  it('bool thật + 1/0 giữ semantics, thiếu giữ undefined', () => {
    const parsed = OperatorModelSchema.parse({
      userId: 'u1', isAdministrator: true, isRoot: 0, isHospAdministrator: '1',
    });
    expect(parsed.isAdministrator).toBe(true);
    expect(parsed.isRoot).toBe(false);
    expect(parsed.isHospAdministrator).toBe(true);
    const missing = OperatorModelSchema.parse({ userId: 'u1' });
    expect(missing.isRoot).toBeUndefined();
    expect('isRoot' in missing).toBe(false);
  });
  it('rác/null thành false fail-closed, không cấp quyền giả', () => {
    for (const bad of [...BAD, null]) {
      const parsed = OperatorModelSchema.parse({ userId: 'u1', isAdministrator: bad, isRoot: bad });
      expect(parsed.isAdministrator).toBe(false);
      expect(parsed.isRoot).toBe(false);
    }
  });
});

describe('dot-2077 SysDepartment yjbz/mzzybz', () => {
  it('danh sách khoa không vỡ vì 1 dòng cờ rác', () => {
    const rows = z.array(SysDepartmentSchema).parse([
      { id: 'd1', yjbz: true, mzzybz: 1 },
      { id: 'd2', yjbz: '0', mzzybz: 0 },
      { id: 'd3', yjbz: 'true', mzzybz: Infinity },
      { id: 'd4', yjbz: [1], mzzybz: {} },
      { id: 'd5', yjbz: null, mzzybz: null },
      { id: 'd6' },
    ]);
    expect(rows.map((r) => r.yjbz)).toEqual([true, false, null, null, null, undefined]);
    expect(rows.map((r) => r.mzzybz)).toEqual([1, 0, null, null, null, undefined]);
  });
});

describe('dot-2077 MenuAuthRequest', () => {
  it('IsRoot/IsAdministrator rác -> false, ValidLimit rác -> true giữ giới hạn', () => {
    const parsed = MenuAuthRequestSchema.parse({
      IsRoot: 'true', IsAdministrator: {}, ValidLimit: 'false',
    });
    expect(parsed.IsRoot).toBe(false);
    expect(parsed.IsAdministrator).toBe(false);
    expect(parsed.ValidLimit).toBe(true);
    expect(MenuAuthRequestSchema.parse({ IsRoot: 1, ValidLimit: false }))
      .toMatchObject({ IsRoot: true, ValidLimit: false });
    expect('ValidLimit' in MenuAuthRequestSchema.parse({})).toBe(false);
  });
});

describe('dot-2077 envelope', () => {
  const schema = BusResultSchema(z.object({ Id: z.string() }));
  it('msg/sub_* sai kiểu thành null, số thành chuỗi, data/code nguyên vẹn', () => {
    const parsed = schema.parse({
      code: 10000, msg: {}, sub_code: 40004, sub_msg: ['x'], data: { Id: 'a' },
    });
    expect(parsed).toMatchObject({ code: 10000, msg: null, sub_code: '40004', sub_msg: null });
    expect(parsed.data?.Id).toBe('a');
    expect(schema.parse({ code: 40004, msg: 'lỗi', data: null }).msg).toBe('lỗi');
  });
  it('code quyết định success/fail: Infinity/NaN/lẻ/chuỗi/object fail-closed', () => {
    for (const bad of [Infinity, NaN, 10000.5, '10000', true, {}, [10000], null]) {
      expect(schema.safeParse({ code: bad, data: null }).success).toBe(false);
    }
    // Mã nguyên lạ vẫn qua để api-client xử lý != 10000 như cũ.
    expect(schema.parse({ code: -1, data: null }).code).toBe(-1);
    expect(schema.parse({ code: 99999, data: null }).code).toBe(99999);
  });
  it('RequestEnvelope OrganizeId rác -> null, AppId/Timestamp vẫn strict', () => {
    const req = RequestEnvelopeSchema(z.string());
    const ok = req.parse({
      AppId: 'CIS', OrganizeId: {}, Timestamp: '2026-12-11T10:00:00.000Z', Data: 'x',
    });
    expect(ok.OrganizeId).toBeNull();
    expect(req.safeParse({ AppId: '', Timestamp: '2026-12-11T10:00:00.000Z' }).success).toBe(false);
    expect(req.safeParse({ AppId: 'CIS', Timestamp: '2026-12-11' }).success).toBe(false);
  });
  it('Pagination field nullable rác -> null, hợp lệ giữ nguyên', () => {
    expect(PaginationSchema.parse({ rows: 15, page: 1, records: 0, total: 2, sidx: 'Name' }))
      .toMatchObject({ rows: 15, page: 1, records: 0, total: 2, sidx: 'Name' });
    expect(PaginationSchema.parse({
      rows: Infinity, page: 0, records: -1, total: 1.5, sidx: {}, sord: true,
    })).toMatchObject({ rows: null, page: null, records: null, total: null, sidx: null, sord: null });
    expect(PaginationSchema.parse({ rows: null }).rows).toBeNull();
    expect('rows' in PaginationSchema.parse({})).toBe(false);
  });
  it('OLPagination optional rác lùi an toàn, offset/limit strict', () => {
    const ol = OLPaginationSchema(z.object({ keyword: z.string().optional() }));
    const parsed = ol.parse({
      order: {}, sort: 'Account', offset: 0, limit: 15, search: [], total: Infinity,
    });
    expect(parsed).toMatchObject({ order: null, sort: 'Account', offset: 0, limit: 15, search: null });
    expect(parsed.total).toBeUndefined();
    for (const bad of [{ offset: Infinity, limit: 15 }, { offset: 0, limit: 0 }, { offset: -1, limit: 15 }, { offset: '0', limit: 15 }]) {
      expect(ol.safeParse(bad).success).toBe(false);
    }
  });
  it('JqGridPage đếm bắt buộc strict int, không bịa tổng', () => {
    const grid = JqGridPageSchema(z.object({ Id: z.string() }));
    expect(grid.parse({ rows: [{ Id: '1' }], total: 2, page: 1, records: 17 }).records).toBe(17);
    for (const bad of [Infinity, NaN, 1.5, '17', {}, null]) {
      expect(grid.safeParse({ rows: [], total: 0, page: 1, records: bad }).success).toBe(false);
    }
  });
});
