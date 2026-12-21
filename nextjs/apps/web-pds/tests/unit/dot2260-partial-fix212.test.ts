import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildSysUserPageBody, SysUserPageDataSchema, toPublicUser, usersError } from '@/lib/users';
import { ApiError } from '@his-next/api-client';

/**
 * dot-2260 (verify252 partial-fix212): đóng residual cuối users.ts
 * rows z.array(z.unknown()) của trang người dùng web-pds (mẫu
 * web-sett dot-2252/web-or dot-2253/web-base-web dot-2254/web-cis
 * dot-2255/web-emr dot-2256/web-herp dot-2257/web-mrms
 * dot-2258/web-mrqc dot-2259). Spec .NET đối chiếu trực tiếp:
 * SysUserController.GetPagintionUserListAsync
 * (HIS.BaseAPI/Controllers/SysUserController.cs:28-31) ->
 * SysUserDmnService.GetPagintionUserList
 * (NewtouchHIS.Base.DomainService/SysUser/SysUserDmnService.cs:24,
 * 56-78) dựng từng `new SysUserVO` qua GetJoinOrderbyPageList
 * (BaseDmnService.cs:276-286, PageIndexOffset cs:367-374) — rows
 * luôn mảng object VO; danh tính Account/Id/TopOrganizeId từ bảng
 * chính a=SysUserVEntity [Required] string (SysUserVEntity.cs:
 * 19-32); gh/Name/DepartmentCode/OrganizeId (c) + DepartmentName
 * (d) LEFT JOIN nullable (org guard cs:39 chỉ bắt c.Id),
 * OrganizeName/LanguageType/Locked nullable, zt [Required] nhưng
 * live có thể null nên không siết. Dòng rác/thiếu danh tính/rows
 * null-thiếu (kể cả total=0, dot-2210 còn cho qua)/lệch total ->
 * schema fail -> ApiClient BAD_SCHEMA -> usersError 502; rỗng
 * thật + trang vượt cuối giữ nguyên. Khác mẫu: PDS route khóa
 * offset nguyên thập phân safe-int min 0 KHÔNG trần, không refine
 * thẳng hàng, limit 1..100 mặc định 20; chi tiết [account]
 * offset 0/limit 10 keyword (không quét); không withSessionRefresh
 * — pageParamsOf giữ semantics trunc dot-2210 (limit hỏng -> 1,
 * không trần), caller thật không đổi; lọc khoa slice exact BFF.
 */

const row = {
  gh: '000000',
  name: 'Quan tri vien',
  departmentCode: 'KS01',
  departmentName: 'Khoa Noi',
  organizeId: 'ORG1',
  organizeName: null,
  id: 'U1',
  topOrganizeId: 'ORG1',
  account: '000000',
  languageType: null,
  locked: false,
  zt: '1',
};
/** User chưa gắn staff/khoa: mọi field LEFT JOIN + nullable đều null/thiếu. */
const rowNoStaff = {
  gh: null,
  name: null,
  departmentCode: null,
  departmentName: null,
  organizeId: null,
  organizeName: null,
  id: 'U2',
  topOrganizeId: 'ORG1',
  account: 'NV0002',
  languageType: null,
  locked: null,
  zt: null,
};

describe('dot-2260 SysUserPageDataSchema fail-closed (web-pds)', () => {
  it('dòng thật + dòng LEFT JOIN null + zt/languageType/locked null giữ nguyên', () => {
    const page = SysUserPageDataSchema(0, 20).parse({ total: 2, rows: [row, rowNoStaff] });
    expect(page.rows.map((r) => r.account)).toEqual(['000000', 'NV0002']);
    expect(page.rows[1]).toMatchObject({ gh: null, departmentName: null, zt: null, locked: null });
  });

  it('field nhạy cảm vendor vẫn bị toPublicUser loại sau schema', () => {
    const page = SysUserPageDataSchema(0, 20).parse({
      total: 1,
      rows: [{ ...row, userPassword: 'x', userSecretkey: 'y' }],
    });
    const pub = toPublicUser(page.rows[0]) as Record<string, unknown>;
    expect(pub['userPassword']).toBeUndefined();
    expect(pub['userSecretkey']).toBeUndefined();
    expect(pub['account']).toBe('000000');
  });

  it('rỗng thật []+total 0 và trang vượt cuối []+total>0 giữ nguyên', () => {
    expect(SysUserPageDataSchema(0, 20).parse({ total: 0, rows: [] })).toEqual({
      total: 0,
      rows: [],
    });
    expect(SysUserPageDataSchema(100, 20).parse({ total: 7, rows: [] }).total).toBe(7);
    // offset không tròn limit (route PDS không refine thẳng hàng):
    // PageIndexOffset(25,20)=2 -> slice dòng 20..39, total 7 -> [].
    expect(SysUserPageDataSchema(25, 20).parse({ total: 7, rows: [] }).rows).toEqual([]);
    // offset 5/limit 2 -> start 4, total 7 -> đúng 2 dòng.
    expect(SysUserPageDataSchema(5, 2).parse({ total: 7, rows: [row, rowNoStaff] }).rows).toHaveLength(2);
  });

  it('dòng rác/thiếu danh tính fail: {}, null, vô hướng, mảng lồng, thiếu/trắng/sai kiểu id/account/topOrganizeId', () => {
    const schema = SysUserPageDataSchema(0, 20);
    for (const bad of [
      {},
      null,
      '000000',
      42,
      true,
      [row],
      { ...row, id: undefined },
      { ...row, account: null },
      { ...row, topOrganizeId: '   ' },
      { ...row, account: '' },
      { ...row, id: 123 },
      { ...row, account: { v: '000000' } },
      { ...row, topOrganizeId: ['ORG1'] },
    ]) {
      expect(() => schema.parse({ total: 1, rows: [bad] })).toThrow();
    }
    // 1 dòng rác lẫn trong dòng thật cũng fail cả trang, không lọc lặng.
    expect(() => schema.parse({ total: 2, rows: [row, {}] })).toThrow();
  });

  it('rows null/thiếu/không phải mảng và total hỏng fail, không thành rỗng/tổng giả', () => {
    const schema = SysUserPageDataSchema(0, 20);
    for (const bad of [
      { total: 7, rows: null },
      { total: 7 },
      // dot-2210 còn cho rows=null+total=0 qua checkedUpstreamRows;
      // ToPageListAsync luôn trả List nên nay fail.
      { total: 0, rows: null },
      { total: 1, rows: row },
      { total: -1, rows: [] },
      { total: 1.5, rows: [row] },
      { total: '7', rows: [] },
      { total: Infinity, rows: [] },
      { total: NaN, rows: [] },
      { total: 2 ** 53, rows: [] },
      { rows: [] },
      null,
    ]) {
      expect(() => schema.parse(bad)).toThrow();
    }
  });

  it('rows.length lệch slice total/offset/limit fail (kể cả dept-fetch trần 1000, detail limit 10)', () => {
    expect(() => SysUserPageDataSchema(0, 20).parse({ total: 7, rows: [row] })).toThrow();
    expect(() => SysUserPageDataSchema(0, 20).parse({ total: 0, rows: [row] })).toThrow();
    const five = Array.from({ length: 5 }, (_, i) => ({ ...row, id: `U${i}`, account: `NV${i}` }));
    expect(SysUserPageDataSchema(20, 20).parse({ total: 25, rows: five }).rows).toHaveLength(5);
    expect(() => SysUserPageDataSchema(20, 20).parse({ total: 25, rows: [row] })).toThrow();
    // Chi tiết [account] PDS: offset 0/limit 10 keyword=account.
    expect(SysUserPageDataSchema(0, 10).parse({ total: 1, rows: [row] }).rows).toHaveLength(1);
    expect(() => SysUserPageDataSchema(0, 10).parse({ total: 15, rows: [row] })).toThrow();
    const thousand = Array.from({ length: 1000 }, (_, i) => ({
      ...row,
      id: `U${i}`,
      account: `NV${i}`,
    }));
    expect(SysUserPageDataSchema(0, 1000).parse({ total: 1500, rows: thousand }).rows).toHaveLength(
      1000,
    );
    // Cửa sổ hỏng (offset ngoài safe-int route không trần) fail tường minh.
    expect(() => SysUserPageDataSchema(2 ** 53, 20).parse({ total: 0, rows: [] })).toThrow();
  });

  it('body phân trang hỏng chuẩn hóa khớp schema, semantics PDS dot-2210 (trunc, limit hỏng -> 1, không trần)', () => {
    // Caller thật của route (offset >= 0, limit 1..100) không đổi.
    const ok = buildSysUserPageBody('ORG1', { offset: 10, limit: 5 });
    expect(ok['Data']).toMatchObject({ offset: 10, limit: 5 });
    // Chi tiết [account]: limit 10 + keyword giữ nguyên.
    const detail = buildSysUserPageBody('ORG1', { offset: 0, limit: 10, keyword: '000000' });
    expect(detail['Data']).toMatchObject({
      offset: 0,
      limit: 10,
      queryParams: { keyword: '000000' },
    });
    // Lọc khoa: offset không thẳng hàng giữ nguyên cho slice exact BFF.
    const dept = buildSysUserPageBody('ORG1', { offset: 15, limit: 20 });
    expect(dept['Data']).toMatchObject({ offset: 15, limit: 20 });
    // Thập phân trunc như dot-2210 (không về 0/20 như MRQC).
    const frac = buildSysUserPageBody('ORG1', { offset: 2.9, limit: 20.9 });
    expect(frac['Data']).toMatchObject({ offset: 2, limit: 20 });
    const nonFinite = buildSysUserPageBody('ORG1', { offset: Infinity, limit: NaN });
    expect(nonFinite['Data']).toMatchObject({ offset: 0, limit: 1 });
    const bad = buildSysUserPageBody('ORG1', { offset: -5, limit: 0 });
    expect(bad['Data']).toMatchObject({ offset: 0, limit: 1 });
    // Không trần limit ở tầng này (route đã trần 100; 1000 chỉ là
    // dept-fetch nội bộ) — giữ semantics dot-2210.
    const uncapped = buildSysUserPageBody('ORG1', { offset: 10, limit: 5000 });
    expect(uncapped['Data']).toMatchObject({ offset: 10, limit: 5000 });
  });

  it('wiring: users.ts bỏ rows unknown nullable + checkedUpstreamRows, schema theo cửa sổ', () => {
    const src = readFileSync(join(process.cwd(), 'src', 'lib', 'users.ts'), 'utf8');
    expect(src).not.toContain('rows: z.array(z.unknown())');
    expect(src).toContain('SysUserPageDataSchema(0, DEPT_FILTER_FETCH_LIMIT)');
    expect(src).toContain('SysUserPageDataSchema(offset, limit)');
    expect(src).not.toContain('page.rows ?? []');
    expect(src).not.toContain('checkedUpstreamRows(page');
  });

  it('lỗi schema thành 502 tường minh qua usersError (BAD_SCHEMA của ApiClient)', async () => {
    const res = usersError(
      new ApiError('Dữ liệu trả về không đúng định dạng', { code: 'BAD_SCHEMA', status: 200 }),
      'danh sách người dùng',
    );
    expect(res.status).toBe(502);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body['ok']).toBe(false);
    expect(body['kind']).toBe('UPSTREAM');
  });
});
