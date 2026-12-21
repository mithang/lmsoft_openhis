import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { heldRolesOf, parseHeldRoles } from '@/lib/user-roles';

/**
 * dot-2160 partial-fix114 (verify154, mẫu dot-2158 web-or): vai trò
 * đang giữ web-mrms nuốt payload lạ thành rỗng/thiếu giả ở cả hai
 * lớp — BFF parseHeldRoles (data không phải mảng/phần tử rác/vai trò
 * giữ thiếu id-text/code-value lạ/trùng id → [] hoặc thiếu, route vẫn
 * ok:true) và client UserDetailClient (Array.isArray(body.data) ?
 * filter : []). Spec gốc SsoAdminController.GetRoleList:
 * BusResult<List<RoleTreeNode>>, rỗng thật khi tổ chức chưa có vai
 * trò; id=Id khóa chính, text=Name [Required], code=Code nullable,
 * checkstate int 0/1. BFF ok:true luôn data=HeldRole[] +
 * count=data.length; lệch shape → lỗi tường minh, [] thật giữ nguyên.
 */
describe('dot-2160 web-mrms held roles fail-closed (partial-fix114)', () => {
  it('parseHeldRoles: [] thật và vai trò giữ thật giữ nguyên, không giữ bỏ qua', () => {
    expect(parseHeldRoles([])).toEqual([]);
    expect(parseHeldRoles([
      { id: 'r1', text: 'Quản trị', code: 'ADMIN', checkstate: 1, selected: true },
      { id: 'r2', text: 'Bác sĩ', code: null, checkstate: 0, selected: false },
      { id: 'r3', text: 'Điều dưỡng', code: null, checkstate: 1, selected: true },
      { id: 'r4', text: 'Kế toán', value: 'KT', checkstate: '1' },
    ])).toEqual([
      { id: 'r1', name: 'Quản trị', code: 'ADMIN' },
      { id: 'r3', name: 'Điều dưỡng', code: null },
      { id: 'r4', name: 'Kế toán', code: 'KT' },
    ]);
    // Dạng bọc {rows} cũ vẫn nhận; rows rỗng thật là [].
    expect(parseHeldRoles({ rows: [] })).toEqual([]);
  });

  it('parseHeldRoles: data lạ/phần tử rác/vai trò giữ hỏng/code-value lạ → null', () => {
    for (const bad of [null, undefined, 'x', 1, true, {}, { rows: 'x' }, { rows: null }]) {
      expect(parseHeldRoles(bad)).toBeNull();
    }
    for (const badRow of [null, 'x', 1, true, [{ id: 'r1', text: 'A', checkstate: 1 }]]) {
      expect(parseHeldRoles([badRow])).toBeNull();
    }
    expect(parseHeldRoles([{ text: 'Thiếu id', checkstate: 1 }])).toBeNull();
    expect(parseHeldRoles([{ id: 'r1', checkstate: 1 }])).toBeNull();
    expect(parseHeldRoles([{ id: 1, text: 'A', checkstate: 1 }])).toBeNull();
    expect(parseHeldRoles([{ id: 'r1', text: {}, checkstate: 1 }])).toBeNull();
    expect(parseHeldRoles([{ id: 'r1', text: 'A', code: 1, checkstate: 1 }])).toBeNull();
    expect(parseHeldRoles([{ id: 'r1', text: 'A', code: {}, checkstate: 1 }])).toBeNull();
    expect(parseHeldRoles([{ id: 'r1', text: 'A', value: 1, checkstate: 1 }])).toBeNull();
    expect(parseHeldRoles([{ id: 'r1', text: 'A', code: 'A', value: {}, checkstate: 1 }])).toBeNull();
    expect(parseHeldRoles([
      { id: 'r1', text: 'A', checkstate: 1 },
      { id: ' r1 ', text: 'Trùng sau trim', checkstate: 1 },
    ])).toBeNull();
  });

  it('heldRolesOf: [] thật + dòng thật giữ nguyên; data/count lạ → null', () => {
    expect(heldRolesOf([], 0)).toEqual([]);
    expect(heldRolesOf([
      { id: 'r1', name: 'Quản trị', code: 'ADMIN' },
      { id: 'r2', name: 'Bác sĩ', code: null },
    ], 2)).toEqual([
      { id: 'r1', name: 'Quản trị', code: 'ADMIN' },
      { id: 'r2', name: 'Bác sĩ', code: null },
    ]);
    for (const bad of [null, undefined, 'x', 1, true, {}]) {
      expect(heldRolesOf(bad, 0)).toBeNull();
    }
    expect(heldRolesOf([], 1)).toBeNull();
    expect(heldRolesOf([{ id: 'r1', name: 'A', code: null }], 0)).toBeNull();
    expect(heldRolesOf([], undefined)).toBeNull();
    expect(heldRolesOf([], '0')).toBeNull();
    expect(heldRolesOf([], 0.5)).toBeNull();
  });

  it('heldRolesOf: dòng rác/thiếu danh tính/code lạ/trùng id → null, không lọc thiếu giả', () => {
    for (const badRow of [
      null, 'x', 1, true, [],
      { name: 'Thiếu id', code: null },
      { id: '  ', name: 'A', code: null },
      { id: 'r1', code: null },
      { id: 'r1', name: 'A' },
      { id: 'r1', name: 'A', code: '' },
      { id: 'r1', name: 'A', code: 1 },
      { id: 'r1', name: 'A', code: {} },
    ]) {
      expect(heldRolesOf([badRow], 1)).toBeNull();
    }
    expect(heldRolesOf([
      { id: 'r1', name: 'A', code: null },
      { id: 'r1', name: 'Trùng', code: null },
    ], 2)).toBeNull();
  });

  it('source-lock: route 502 khi parse null, client qua heldRolesOf không set trần []', () => {
    const route = readFileSync(join(process.cwd(), 'src/app/api/sso-admin/route.ts'), 'utf8');
    expect(route).toContain('if (!roles) throw new Error');
    expect(route).toContain('Dữ liệu vai trò trả về không đúng định dạng');
    const ui = readFileSync(
      join(process.cwd(), 'src/app/he-thong/nguoi-dung/[account]/UserDetailClient.tsx'), 'utf8');
    expect(ui).toContain('heldRolesOf(body.data, body.count)');
    expect(ui).toContain('if (!data) throw new Error');
    expect(ui).not.toContain('body.data.filter(');
    expect(ui).toContain('chưa được gán vai trò nào');
  });
});
