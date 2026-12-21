import { describe, expect, it } from 'vitest';
import { buildSysUserPageBody, SysUserPageDataSchema, usersError } from '@/lib/users';
import { ApiError } from '@his-next/api-client';

/**
 * dot-2254 (verify246 partial-fix206): đóng residual users.ts rows
 * z.array(z.unknown()) của trang người dùng Base Web (mẫu web-sett dot-2252/web-or dot-2253).
 * Spec .NET: SysUserController.GetPagintionUserListAsync ->
 * SysUserDmnService.GetPagintionUserList dựng từng `new SysUserVO`
 * qua GetJoinOrderbyPageList (rows=ToPageListAsync(PageIndexOffset
 * (offset,limit),limit,totalNumber), total=totalNumber) — rows luôn
 * mảng object VO; danh tính Account/Id/TopOrganizeId từ bảng chính
 * a=SysUserVEntity [Required] string; gh/Name/DepartmentCode/
 * OrganizeId (c) + DepartmentName (d) LEFT JOIN nullable,
 * OrganizeName/LanguageType/Locked nullable, zt [Required] nhưng
 * live có thể null nên không siết. Dòng rác/thiếu danh tính/rows
 * null-thiếu/lệch total -> schema fail -> ApiClient BAD_SCHEMA ->
 * usersError 502; rỗng thật + trang vượt cuối giữ nguyên.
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

describe('dot-2254 SysUserPageDataSchema fail-closed (web-base-web)', () => {
  it('dòng thật + dòng LEFT JOIN null + zt/languageType/locked null giữ nguyên', () => {
    const page = SysUserPageDataSchema(0, 20).parse({ total: 2, rows: [row, rowNoStaff] });
    expect(page.rows.map((r) => r.account)).toEqual(['000000', 'NV0002']);
    expect(page.rows[1]).toMatchObject({ gh: null, departmentName: null, zt: null, locked: null });
  });

  it('rỗng thật []+total 0 và trang vượt cuối []+total>0 giữ nguyên', () => {
    expect(SysUserPageDataSchema(0, 20).parse({ total: 0, rows: [] })).toEqual({ total: 0, rows: [] });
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

  it('rows.length lệch slice total/offset/limit fail (kể cả dept-fetch trần 1000)', () => {
    // total 7 nhưng chỉ 1 dòng ở trang đầu limit 20 -> thiếu dòng giả.
    expect(() => SysUserPageDataSchema(0, 20).parse({ total: 7, rows: [row] })).toThrow();
    // total 0 nhưng có dòng -> lệch.
    expect(() => SysUserPageDataSchema(0, 20).parse({ total: 0, rows: [row] })).toThrow();
    // Trang 2 (offset 20/limit 20) total 25 -> đúng 5 dòng.
    const five = Array.from({ length: 5 }, (_, i) => ({ ...row, id: `U${i}`, account: `NV${i}` }));
    expect(SysUserPageDataSchema(20, 20).parse({ total: 25, rows: five }).rows).toHaveLength(5);
    expect(() => SysUserPageDataSchema(20, 20).parse({ total: 25, rows: [row] })).toThrow();
    // Lọc khoa lấy trần 1000: total>1000 thì đúng 1000 dòng là hợp lệ.
    const thousand = Array.from({ length: 1000 }, (_, i) => ({ ...row, id: `U${i}`, account: `NV${i}` }));
    expect(SysUserPageDataSchema(0, 1000).parse({ total: 1500, rows: thousand }).rows).toHaveLength(1000);
  });

  it('body phân trang hỏng được chuẩn hóa khớp schema (offset/limit không gửi trần)', () => {
    const bad = buildSysUserPageBody('ORG1', { offset: -5, limit: 0 });
    expect(bad['Data']).toMatchObject({ offset: 0, limit: 20 });
    const inf = buildSysUserPageBody('ORG1', { offset: Infinity, limit: Infinity });
    expect(inf['Data']).toMatchObject({ offset: 0, limit: 20 });
    const capped = buildSysUserPageBody('ORG1', { offset: 10, limit: 5000 });
    expect(capped['Data']).toMatchObject({ offset: 10, limit: 1000 });
    const ok = buildSysUserPageBody('ORG1', { offset: 10, limit: 5 });
    expect(ok['Data']).toMatchObject({ offset: 10, limit: 5 });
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
