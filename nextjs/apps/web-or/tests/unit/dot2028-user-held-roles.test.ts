import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isSsoAdminReadAction } from '@/lib/sso-admin';
import { parseHeldRoles } from '@/lib/user-roles';

describe('dot-2028 vai trò đang giữ OR (SsoAdmin GetRoleList)', () => {
  it('allowlist chỉ GetRoleList đọc; ghi vai trò + action ngoài phạm vi vẫn chặn', () => {
    expect(isSsoAdminReadAction('GetRoleList')).toBe(true);
    expect(isSsoAdminReadAction('SubmitRoleForm')).toBe(false);
    expect(isSsoAdminReadAction('DeleteRoleForm')).toBe(false);
    // dot-2028 chỉ nối vai trò đang giữ — không mở thêm nhật ký/lưới vai trò.
    expect(isSsoAdminReadAction('GetSysLogGridJson')).toBe(false);
    expect(isSsoAdminReadAction('GetRoleGridJson')).toBe(false);
  });
  it('parseHeldRoles chỉ giữ checkstate>0/selected; lệch shape fail-closed (dot-2158)', () => {
    expect(parseHeldRoles([
      { id: 'r1', text: 'Quản trị', code: 'ADMIN', checkstate: 1 },
      { id: 'r2', text: 'Bác sĩ', code: 'BS', checkstate: 0 },
      { id: 'r4', text: 'Điều dưỡng', value: 'DD', selected: true },
    ])).toEqual([
      { id: 'r1', name: 'Quản trị', code: 'ADMIN' },
      { id: 'r4', name: 'Điều dưỡng', code: 'DD' },
    ]);
    // dot-2158: trùng id/thiếu id-text ở vai trò đang giữ, phần tử rác
    // và data không phải mảng từng bị bỏ/nuốt thành thiếu/rỗng giả —
    // nay null (route 502 tường minh); [] thật vẫn là [].
    expect(parseHeldRoles([{ id: 'r1', text: 'A', checkstate: 1 }, { id: 'r1', text: 'Trùng', checkstate: 2 }])).toBeNull();
    expect(parseHeldRoles([{ id: '', text: 'Thiếu id', checkstate: 1 }])).toBeNull();
    expect(parseHeldRoles([{ id: 'r3', text: '  ', checkstate: 1 }])).toBeNull();
    expect(parseHeldRoles([null])).toBeNull();
    expect(parseHeldRoles(['x'])).toBeNull();
    expect(parseHeldRoles(null)).toBeNull();
    expect(parseHeldRoles([])).toEqual([]);
    expect(parseHeldRoles({ rows: [{ id: 'r9', text: 'Kế toán', checkstate: 1 }] }))
      .toEqual([{ id: 'r9', name: 'Kế toán', code: null }]);
  });
  it('route guard 401 trước schema/allowlist, bắt targetUserId, lib ghi đè userId đích', () => {
    const route = readFileSync('src/app/api/sso-admin/route.ts', 'utf8');
    expect(route.indexOf('status: 401')).toBeLessThan(route.indexOf('status: 403'));
    expect(route).toContain("action === 'GetRoleList' && !targetUserId");
    expect(route).toContain('parseHeldRoles(raw)');
    const lib = readFileSync('src/lib/sso-admin.ts', 'utf8');
    expect(lib).toContain("action === 'GetRoleList' && params.targetUserId");
    expect(lib).toContain('{ userId: params.targetUserId }');
    expect(lib).toContain('topOrganizeId: operator.topOrganizeId ?? operator.organizeId');
  });
  it('chi tiết người dùng gọi GetRoleList thật, không còn placeholder', () => {
    const ui = readFileSync('src/app/nguoi-dung/[account]/UserDetailClient.tsx', 'utf8');
    expect(ui).toContain("action: 'GetRoleList', targetUserId: userId");
    expect(ui).not.toContain('Chưa có dữ liệu — chưa làm');
    expect(ui).toContain('chưa được gán vai trò nào');
  });
});
