import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeUser } from '@/app/quan-tri/nguoi-dung/vai-tro/UserRolesClient';
import { identityText, pickIdentityText } from '@/lib/identity-text';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2064 (verify60, residual verify59): SSO MenuWrite/UserRoles
// pick còn String(...) — object nạp form menu '[object Object]'
// rồi Lưu ghi đè, mảng thành userId/organizeId giả ghi vai trò.
describe('dot-2064 SSO pick identity', () => {
  it('identityText/pickIdentityText: rác lùi alias thật', () => {
    expect(identityText(' M1 ')).toBe('M1');
    expect(identityText(5)).toBe('5');
    for (const v of [['M1'], {}, true, Infinity, NaN, 'Infinity', '  ']) {
      expect(identityText(v)).toBe('');
    }
    expect(pickIdentityText({ id: ['M1'], Id: 'M2' }, 'id', 'Id')).toBe('M2');
    expect(pickIdentityText({ id: {}, Id: null }, 'id', 'Id')).toBe('');
    expect(pickIdentityText(null, 'id')).toBe('');
  });
  it('normalizeUser: userId/organizeId rác không thành khóa ghi giả', () => {
    expect(
      normalizeUser({
        userId: ['U1'],
        UserId: 'U2',
        name: {},
        userName: 'Nguyen Van A',
        account: true,
        code: 'nv01',
        departmentName: '  ',
        deptName: 'Khoa Noi',
        organizeId: Infinity,
        OrganizeId: 'org1',
      }),
    ).toEqual({
      userId: 'U2',
      name: 'Nguyen Van A',
      code: 'nv01',
      dept: 'Khoa Noi',
      organizeId: 'org1',
    });
    expect(normalizeUser({ userId: {}, organizeId: ['org1'] }).userId).toBe('');
  });
  it('MenuWrite/UserRoles dùng pickIdentityText, hết String pick', () => {
    const menu = read('src/app/quan-tri/menu/MenuWriteClient.tsx');
    const roles = read('src/app/quan-tri/nguoi-dung/vai-tro/UserRolesClient.tsx');
    expect(menu).toContain('pickIdentityText(raw, ...ks)');
    expect(menu).not.toContain('String(raw[k])');
    expect(roles).toContain('pickIdentityText(r, ...ks)');
    expect(roles).not.toContain('String(r[k])');
  });
});
