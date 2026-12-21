import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseHeldRoles } from '@/lib/user-roles';
import { BASE_READ_ACTIONS } from '@/lib/base-actions';

/** dot-2025: vai trò đang giữ ở chi tiết người dùng — RoleController.GetRoleList
 * gốc (checkstate = Count Sys_UserRole), đọc qua BFF /api/base. */
describe('dot-2025 parseHeldRoles', () => {
  it('chỉ giữ checkstate>0, trim, code rỗng -> null; lệch shape fail-closed (dot-2159)', () => {
    expect(
      parseHeldRoles([
        { id: ' r1 ', text: ' Quản trị ', value: ' ADMIN ', checkstate: 1 },
        { id: 'r2', text: 'Bác sĩ', value: 'BS', checkstate: 0 },
        { id: 'r4', text: 'Điều dưỡng', value: ' ', checkstate: '1' },
      ], 3),
    ).toEqual([
      { id: 'r1', name: 'Quản trị', code: 'ADMIN' },
      { id: 'r4', name: 'Điều dưỡng', code: null },
    ]);
  });
  it('data/count lệch shape -> null (dot-2159), [] thật giữ nguyên, không bịa vai trò', () => {
    expect(parseHeldRoles(null, 0)).toBeNull();
    expect(parseHeldRoles({ rows: [{ id: 'r1', text: 'A', value: null, checkstate: 1 }] }, 1)).toHaveLength(1);
    expect(parseHeldRoles({}, 0)).toBeNull();
    expect(parseHeldRoles([], 0)).toEqual([]);
    expect(parseHeldRoles([{ id: 'r1', text: 'A', value: null, checkstate: 1 }, { id: 'r1', text: 'Trùng', value: 'X', checkstate: 2 }], 2)).toBeNull();
    expect(parseHeldRoles([{ id: '', text: 'Thiếu id', value: null, checkstate: 1 }], 1)).toBeNull();
    expect(parseHeldRoles([{ id: 'r3', text: '  ', value: null, checkstate: 1 }], 1)).toBeNull();
    expect(parseHeldRoles([null], 1)).toBeNull();
    expect(parseHeldRoles(['junk'], 1)).toBeNull();
  });
  it('allowlist đọc có Role_GetRoleList; UI gọi đúng action, hết placeholder chưa làm', () => {
    expect(BASE_READ_ACTIONS['Role_GetRoleList']).toBe('rows');
    const ui = readFileSync('src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx', 'utf8');
    expect(ui).toContain('/api/base?action=Role_GetRoleList&userId=');
    expect(ui).toContain('parseHeldRoles');
    expect(ui).not.toContain('Chưa có dữ liệu — chưa làm');
  });
});
