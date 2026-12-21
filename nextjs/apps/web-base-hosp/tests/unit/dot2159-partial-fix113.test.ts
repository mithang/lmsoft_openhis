import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseHeldRoles } from '@/lib/user-roles';

/**
 * dot-2159 partial-fix113 (verify153, mẫu dot-2158 web-or): vai trò
 * đang giữ web-base-hosp nuốt payload lạ thành rỗng/thiếu giả — client set
 * trần parseHeldRoles(body.data), parse bỏ dòng rác/thiếu/trùng và
 * data không phải mảng thành []. Spec gốc: HOSP.API
 * BaseController.Role_GetRoleList trả List<Node> (id=Id khóa chính,
 * text=Name, value=Code nullable, checkstate=int Count), rỗng thật
 * khi tổ chức chưa có vai trò; BFF /api/base ok:true kèm
 * count=baseResultCount(data). Lệch shape → null → client lỗi tường
 * minh; [] thật (count 0) giữ nguyên.
 */
describe('dot-2159 web-base-hosp held roles fail-closed (partial-fix113)', () => {
  it('[] thật và vai trò giữ thật giữ nguyên, không giữ bỏ qua', () => {
    expect(parseHeldRoles([], 0)).toEqual([]);
    expect(parseHeldRoles([
      { id: 'r1', text: 'Quản trị', value: 'ADMIN', checkstate: 1 },
      { id: 'r2', text: 'Bác sĩ', value: null, checkstate: 0 },
      { id: 'r3', text: 'Điều dưỡng', value: null, checkstate: 2 },
    ], 3)).toEqual([
      { id: 'r1', name: 'Quản trị', code: 'ADMIN' },
      { id: 'r3', name: 'Điều dưỡng', code: null },
    ]);
    expect(parseHeldRoles({ rows: [] }, 0)).toEqual([]);
  });

  it('data/count lạ → null, không rỗng giả', () => {
    for (const bad of [null, undefined, 'x', 1, true, {}, { rows: 'x' }, { rows: null }]) {
      expect(parseHeldRoles(bad, 0)).toBeNull();
    }
    expect(parseHeldRoles([], 1)).toBeNull();
    expect(parseHeldRoles([{ id: 'r1', text: 'A', value: null, checkstate: 1 }], 0)).toBeNull();
    expect(parseHeldRoles([], undefined)).toBeNull();
    expect(parseHeldRoles([], '0')).toBeNull();
    expect(parseHeldRoles([], 0.5)).toBeNull();
    expect(parseHeldRoles({ rows: [] }, 1)).toBeNull();
  });

  it('phần tử rác/vai trò giữ hỏng/trùng/value lạ → null, không thiếu giả', () => {
    for (const badRow of [null, 'x', 1, true, [{ id: 'r1', text: 'A', checkstate: 1 }]]) {
      expect(parseHeldRoles([badRow], 1)).toBeNull();
    }
    expect(parseHeldRoles([{ text: 'Thiếu id', value: null, checkstate: 1 }], 1)).toBeNull();
    expect(parseHeldRoles([{ id: 'r1', value: null, checkstate: 1 }], 1)).toBeNull();
    expect(parseHeldRoles([{ id: 1, text: 'A', value: null, checkstate: 1 }], 1)).toBeNull();
    expect(parseHeldRoles([{ id: 'r1', text: {}, value: null, checkstate: 1 }], 1)).toBeNull();
    expect(parseHeldRoles([{ id: 'r1', text: 'A', value: 1, checkstate: 1 }], 1)).toBeNull();
    expect(parseHeldRoles([{ id: 'r1', text: 'A', value: {}, checkstate: 1 }], 1)).toBeNull();
    expect(parseHeldRoles([
      { id: 'r1', text: 'A', value: null, checkstate: 1 },
      { id: ' r1 ', text: 'Trùng sau trim', value: null, checkstate: 1 },
    ], 2)).toBeNull();
  });

  it('source-lock: client qua parseHeldRoles(data,count) + lỗi tường minh, giữ [] thật', () => {
    const ui = readFileSync(join(process.cwd(), 'src/app/to-chuc/nguoi-dung/[account]/UserDetailClient.tsx'), 'utf8');
    expect(ui).toContain('parseHeldRoles(body.data, body.count)');
    expect(ui).toContain('if (!heldRoles) throw new Error');
    expect(ui).toContain('Dữ liệu vai trò trả về không đúng định dạng');
    expect(ui).not.toContain('setRoles(parseHeldRoles(body.data))');
    expect(ui).toContain('chưa được gán vai trò nào');
  });
});
