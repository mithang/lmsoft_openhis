import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseHeldRoles } from '@/lib/user-roles';
import { SETT_PARITY_ACTIONS } from '@/lib/sett-parity';

describe('dot-2026 vai trò đang giữ Sett (parity User_Roles)', () => {
  it('User_Roles đã allowlist sẵn, không mở ghi vai trò tại chi tiết', () => {
    expect(SETT_PARITY_ACTIONS).toContain('User_Roles');
    const ui = readFileSync('src/app/nguoi-dung/[account]/UserDetailClient.tsx', 'utf8');
    expect(ui).toContain("action: 'User_Roles'");
    expect(ui).not.toContain('Role_submitRoleUser');
    expect(ui).not.toContain('Chưa có dữ liệu — chưa làm');
  });
  it('parseHeldRoles đúng shape UserRoles158, role tắt vẫn hiện RoleId', () => {
    expect(parseHeldRoles([
      { Id: 'ur1', UserId: 'u1', RoleId: 'r1', roleName: 'Quản trị', roleCode: 'ADMIN' },
      { Id: 'ur2', UserId: 'u1', RoleId: 'r2', roleName: null, roleCode: null },
      { Id: 'ur3', UserId: 'u1', RoleId: 'r1', roleName: 'Quản trị', roleCode: 'ADMIN' },
    ])).toEqual([
      { id: 'r1', name: 'Quản trị', code: 'ADMIN' },
      { id: 'r2', name: 'Vai trò r2 (đã tắt hoặc thiếu tên)', code: null },
    ]);
    // dot-2161: dòng hỏng/data lạ không còn bị nuốt thành []/thiếu giả.
    expect(parseHeldRoles([
      { Id: 'ur4', UserId: 'u1', RoleId: '', roleName: 'Thiếu', roleCode: null },
    ])).toBeNull();
    expect(parseHeldRoles([null])).toBeNull();
    expect(parseHeldRoles(undefined)).toBeNull();
  });
});
