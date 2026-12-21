import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseHeldRoles } from '@/lib/user-roles';

/**
 * dot-2161 partial-fix115 (verify155): held roles web-sett là portal
 * cuối còn nuốt payload lạ thành rỗng/thiếu giả. Spec thật KHÁC
 * GetRoleList/checkstate/count của 9 portal kia: parity User_Roles
 * (ParityService.UserRoles158) Ok(list) — mảng dòng
 * {Id,UserId,RoleId,roleName,roleCode}, left join Sys_Role nên
 * roleName/roleCode null là thật, [] là rỗng thật; envelope BFF
 * parity dùng chung {ok,data,msg} không count, data thô còn nuôi
 * cột roleName/roleCode/RoleId ở /vai-tro.
 */
describe('dot-2161 web-sett held roles fail-closed (partial-fix115)', () => {
  it('[] thật và dòng thật giữ nguyên; role tắt/thiếu tên vẫn hiện RoleId', () => {
    expect(parseHeldRoles([])).toEqual([]);
    expect(parseHeldRoles([
      { Id: 'ur1', UserId: 'u1', RoleId: ' r1 ', roleName: ' Quản trị ', roleCode: ' ADMIN ' },
      { Id: 'ur2', UserId: 'u1', RoleId: 'r2', roleName: null, roleCode: null },
      { Id: 'ur3', UserId: 'u1', RoleId: 'r3', roleName: '  ', roleCode: '' },
    ])).toEqual([
      { id: 'r1', name: 'Quản trị', code: 'ADMIN' },
      { id: 'r2', name: 'Vai trò r2 (đã tắt hoặc thiếu tên)', code: null },
      { id: 'r3', name: 'Vai trò r3 (đã tắt hoặc thiếu tên)', code: null },
    ]);
    // Dòng gán trùng RoleId (SQL không DISTINCT) gộp một vai trò.
    expect(parseHeldRoles([
      { Id: 'ur1', UserId: 'u1', RoleId: 'r1', roleName: 'Quản trị', roleCode: 'ADMIN' },
      { Id: 'ur9', UserId: 'u1', RoleId: 'r1', roleName: 'Quản trị', roleCode: 'ADMIN' },
    ])).toEqual([{ id: 'r1', name: 'Quản trị', code: 'ADMIN' }]);
  });

  it('data lạ (gồm {rows} không thuộc spec action này) → null, không rỗng giả', () => {
    for (const bad of [
      null, undefined, 'x', 1, true, {},
      { rows: [] },
      { rows: [{ RoleId: 'r1', roleName: 'A', roleCode: null }] },
    ]) {
      expect(parseHeldRoles(bad)).toBeNull();
    }
  });

  it('dòng rác/thiếu khóa/sai kiểu → null, không lọc thiếu giả', () => {
    for (const badRow of [
      null, 'x', 1, true, [],
      { roleName: 'Thiếu RoleId', roleCode: null },
      { RoleId: 'r1', roleCode: null },
      { RoleId: 'r1', roleName: 'A' },
      { Id: 'ur1', roleName: 'Chỉ có Id Sys_UserRole', roleCode: null },
      { RoleId: '', roleName: 'A', roleCode: null },
      { RoleId: '  ', roleName: 'A', roleCode: null },
      { RoleId: null, roleName: 'A', roleCode: null },
      { RoleId: 1, roleName: 'A', roleCode: null },
      { RoleId: {}, roleName: 'A', roleCode: null },
      { roleId: 'r1', roleName: 'A', roleCode: null },
      { RoleId: 'r1', roleName: 1, roleCode: null },
      { RoleId: 'r1', roleName: {}, roleCode: null },
      { RoleId: 'r1', roleName: true, roleCode: null },
      { RoleId: 'r1', roleName: 'A', roleCode: 1 },
      { RoleId: 'r1', roleName: 'A', roleCode: {} },
      { RoleId: 'r1', roleName: 'A', roleCode: false },
    ]) {
      expect(parseHeldRoles([badRow])).toBeNull();
    }
    // Một dòng tốt + một dòng hỏng: không trả thiếu lặng lẽ.
    expect(parseHeldRoles([
      { RoleId: 'r1', roleName: 'A', roleCode: null },
      { RoleId: '', roleName: 'Hỏng', roleCode: null },
    ])).toBeNull();
  });

  it('source-lock: BFF validate-only 502, client lỗi tường minh, data thô giữ cho /vai-tro', () => {
    const route = readFileSync(
      join(process.cwd(), 'src/app/api/sett/parity/route.ts'), 'utf8');
    expect(route).toContain("action === 'User_Roles' && parseHeldRoles(result.data) === null");
    expect(route).toContain('Dữ liệu vai trò trả về không đúng định dạng');
    expect(route).toContain('data: result.data');
    const ui = readFileSync(
      join(process.cwd(), 'src/app/nguoi-dung/[account]/UserDetailClient.tsx'), 'utf8');
    expect(ui).toContain('const data = parseHeldRoles(body.data);');
    expect(ui).toContain("if (!data) throw new Error('Dữ liệu vai trò trả về không đúng định dạng');");
    expect(ui).not.toContain('setRoles(parseHeldRoles(body.data))');
    expect(ui).toContain('chưa được gán vai trò nào');
    const vaiTro = readFileSync(join(process.cwd(), 'src/app/vai-tro/page.tsx'), 'utf8');
    expect(vaiTro).toContain("{ key: 'roleName', label: 'Vai trò' }");
    expect(vaiTro).toContain("{ key: 'RoleId', label: 'Mã vai trò' }");
  });
});
