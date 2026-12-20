import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseHeldRoles } from '@/lib/user-roles';
import { BASE_READ_ACTIONS } from '@/lib/base-actions';

/** dot-2025: vai trò đang giữ ở chi tiết người dùng — RoleController.GetRoleList
 * gốc (checkstate = Count Sys_UserRole), đọc qua BFF /api/base. */
describe('dot-2025 parseHeldRoles', () => {
  it('chỉ giữ checkstate>0, trim, bỏ trùng/thiếu id-text, code rỗng -> null', () => {
    expect(
      parseHeldRoles([
        { id: ' r1 ', text: ' Quản trị ', value: ' ADMIN ', checkstate: 1 },
        { id: 'r2', text: 'Bác sĩ', value: 'BS', checkstate: 0 },
        { id: 'r1', text: 'Trùng', value: 'X', checkstate: 2 },
        { id: '', text: 'Thiếu id', checkstate: 1 },
        { id: 'r3', text: '  ', checkstate: 1 },
        { id: 'r4', text: 'Điều dưỡng', value: ' ', checkstate: '1' },
        null,
        'junk',
      ]),
    ).toEqual([
      { id: 'r1', name: 'Quản trị', code: 'ADMIN' },
      { id: 'r4', name: 'Điều dưỡng', code: null },
    ]);
  });
  it('data không phải mảng/{rows} -> rỗng, không bịa vai trò', () => {
    expect(parseHeldRoles(null)).toEqual([]);
    expect(parseHeldRoles({ rows: [{ id: 'r1', text: 'A', checkstate: 1 }] })).toHaveLength(1);
    expect(parseHeldRoles({})).toEqual([]);
  });
  it('allowlist đọc có Role_GetRoleList; UI gọi đúng action, hết placeholder chưa làm', () => {
    expect(BASE_READ_ACTIONS['Role_GetRoleList']).toBe('rows');
    const ui = readFileSync('src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx', 'utf8');
    expect(ui).toContain('/api/base?action=Role_GetRoleList&userId=');
    expect(ui).toContain('parseHeldRoles');
    expect(ui).not.toContain('Chưa có dữ liệu — chưa làm');
  });
});
