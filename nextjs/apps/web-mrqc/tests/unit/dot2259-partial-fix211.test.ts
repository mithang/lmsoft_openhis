import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildSysUserPageBody, SysUserPageDataSchema, usersError } from '@/lib/users';
import { ApiError } from '@his-next/api-client';

/**
 * dot-2259 (verify251 partial-fix211): đóng residual users.ts rows
 * z.array(z.unknown()) của trang người dùng MRQC (mẫu web-sett
 * dot-2252/web-or dot-2253/web-base-web dot-2254/web-cis
 * dot-2255/web-emr dot-2256/web-herp dot-2257/web-mrms dot-2258).
 * Spec .NET: SysUserController.GetPagintionUserListAsync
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
 * null-thiếu/lệch total -> schema fail -> ApiClient BAD_SCHEMA ->
 * usersError 502; rỗng thật + trang vượt cuối giữ nguyên. Khác
 * mẫu: MRQC route khóa offset decimalIntParam(0) mặc định '0'
 * (trần INT32_MAX), limit 1..100 mặc định '20' + refine offset
 * thẳng hàng khi không lọc khoa (dot-1817), chi tiết [account]
 * quét limit 100, không có withSessionRefresh — pageParamsOf mới
 * theo Sett/OR/BaseWeb/EMR/Herp/MRMS (chỉ nguyên, limit hỏng ->
 * 20, trần 1000, offset ngoài safe-int -> 0), caller thật không
 * đổi; nhánh lọc khoa giữ offset không thẳng hàng (slice exact).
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

describe('dot-2259 SysUserPageDataSchema fail-closed (web-mrqc)', () => {
  it('dòng thật + dòng LEFT JOIN null + zt/languageType/locked null giữ nguyên', () => {
    const page = SysUserPageDataSchema(0, 20).parse({ total: 2, rows: [row, rowNoStaff] });
    expect(page.rows.map((r) => r.account)).toEqual(['000000', 'NV0002']);
    expect(page.rows[1]).toMatchObject({ gh: null, departmentName: null, zt: null, locked: null });
  });

  it('rỗng thật []+total 0 và trang vượt cuối []+total>0 giữ nguyên', () => {
    expect(SysUserPageDataSchema(0, 20).parse({ total: 0, rows: [] })).toEqual({
      total: 0,
      rows: [],
    });
    expect(SysUserPageDataSchema(100, 20).parse({ total: 7, rows: [] }).total).toBe(7);
    // offset không tròn limit: PageIndexOffset(25,20)=2 -> slice dòng 20..39.
    expect(SysUserPageDataSchema(25, 20).parse({ total: 7, rows: [] }).rows).toEqual([]);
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
      { total: 0, rows: null },
      { total: 1, rows: row },
      { total: -1, rows: [] },
      { total: 1.5, rows: [row] },
      { total: Infinity, rows: [] },
      { total: NaN, rows: [] },
      { total: 2 ** 53, rows: [] },
      { rows: [] },
      null,
    ]) {
      expect(() => schema.parse(bad)).toThrow();
    }
  });

  it('rows.length lệch slice total/offset/limit fail (kể cả dept-fetch trần 1000, detail limit 100)', () => {
    expect(() => SysUserPageDataSchema(0, 20).parse({ total: 7, rows: [row] })).toThrow();
    expect(() => SysUserPageDataSchema(0, 20).parse({ total: 0, rows: [row] })).toThrow();
    const five = Array.from({ length: 5 }, (_, i) => ({ ...row, id: `U${i}`, account: `NV${i}` }));
    expect(SysUserPageDataSchema(20, 20).parse({ total: 25, rows: five }).rows).toHaveLength(5);
    expect(() => SysUserPageDataSchema(20, 20).parse({ total: 25, rows: [row] })).toThrow();
    // Chi tiết [account] quét trang limit 100 offset=scanned (bội 100).
    expect(SysUserPageDataSchema(100, 100).parse({ total: 105, rows: five }).rows).toHaveLength(5);
    expect(() => SysUserPageDataSchema(100, 100).parse({ total: 105, rows: [row] })).toThrow();
    const thousand = Array.from({ length: 1000 }, (_, i) => ({
      ...row,
      id: `U${i}`,
      account: `NV${i}`,
    }));
    expect(SysUserPageDataSchema(0, 1000).parse({ total: 1500, rows: thousand }).rows).toHaveLength(
      1000,
    );
  });

  it('body phân trang hỏng chuẩn hóa khớp schema, semantics MRQC (nguyên thật, limit hỏng -> 20)', () => {
    // Caller thật của route (offset 0..INT32_MAX, limit 1..100) không đổi.
    const ok = buildSysUserPageBody('ORG1', { offset: 10, limit: 5 });
    expect(ok['Data']).toMatchObject({ offset: 10, limit: 5 });
    // Chi tiết [account]: limit 100 + keyword giữ nguyên.
    const detail = buildSysUserPageBody('ORG1', { offset: 0, limit: 100, keyword: '000000' });
    expect(detail['Data']).toMatchObject({
      offset: 0,
      limit: 100,
      queryParams: { keyword: '000000' },
    });
    // Lọc khoa: offset không thẳng hàng giữ nguyên cho slice exact BFF.
    const dept = buildSysUserPageBody('ORG1', { offset: 15, limit: 20 });
    expect(dept['Data']).toMatchObject({ offset: 15, limit: 20 });
    // Thập phân/Infinity/âm/0 không còn gửi pagination hỏng xuống gốc
    // (không trunc như CIS dot-1607, limit hỏng -> 20 như mặc định route).
    const frac = buildSysUserPageBody('ORG1', { offset: 2.9, limit: Infinity });
    expect(frac['Data']).toMatchObject({ offset: 0, limit: 20 });
    const bad = buildSysUserPageBody('ORG1', { offset: -5, limit: 0 });
    expect(bad['Data']).toMatchObject({ offset: 0, limit: 20 });
    const unsafe = buildSysUserPageBody('ORG1', { offset: 2 ** 53, limit: 20 });
    expect(unsafe['Data']).toMatchObject({ offset: 0, limit: 20 });
    const capped = buildSysUserPageBody('ORG1', { offset: 10, limit: 5000 });
    expect(capped['Data']).toMatchObject({ offset: 10, limit: 1000 });
  });

  it('wiring: users.ts bỏ rows unknown nullable/optional + ?? [], schema theo cửa sổ', () => {
    const src = readFileSync(join(process.cwd(), 'src', 'lib', 'users.ts'), 'utf8');
    expect(src).not.toContain('rows: z.array(z.unknown())');
    expect(src).toContain('SysUserPageDataSchema(0, DEPT_FILTER_FETCH_LIMIT)');
    expect(src).toContain('SysUserPageDataSchema(offset, limit)');
    expect(src).not.toContain('page.rows ?? []');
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
