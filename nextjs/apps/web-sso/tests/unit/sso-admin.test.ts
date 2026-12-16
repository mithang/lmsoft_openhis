import { describe, expect, it } from 'vitest';
import {
  buildTree,
  checkedIds,
  normalizeNotice,
  normalizeRole,
  normalizeShortcutMenu,
  normalizeTreeNode,
  noticeStuLabel,
} from '@/lib/sso-admin-shared';
import { isSsoAdminAction, ssoAdminIdentity } from '@/lib/sso-admin';

describe('sso-admin — whitelist action (dot-142)', () => {
  it('chấp nhận action quản trị SSO, từ chối action ngoài danh sách', () => {
    expect(isSsoAdminAction('GetRoleGridJson')).toBe(true);
    expect(isSsoAdminAction('SubmitMenuSync')).toBe(true);
    expect(isSsoAdminAction('UpdateUserRole')).toBe(true);
    expect(isSsoAdminAction('CheckPwd')).toBe(false);
    expect(isSsoAdminAction('')).toBe(false);
    expect(isSsoAdminAction(null)).toBe(false);
  });

  it('danh tính lấy từ operator session, không từ params browser', () => {
    const id = ssoAdminIdentity({
      userCode: '000000', userId: 'u1', staffId: 's1', topOrganizeId: 'org1',
      roleIdList: ['r1'], isAdministrator: true,
    });
    expect(id).toMatchObject({ userCode: '000000', userId: 'u1', staffId: 's1', topOrganizeId: 'org1' });
    expect(id.roleIdList).toEqual(['r1']);
    expect(id.isRoot).toBe(false);
  });
});

describe('sso-admin-shared — normalize (dot-142)', () => {
  it('shortcut menu camelCase/PascalCase', () => {
    expect(normalizeShortcutMenu({ id: '1', menuName: 'Đăng ký', menuUrl: '/a', appId: 'CIS', px: 2 }))
      .toEqual({ id: '1', appId: 'CIS', menuName: 'Đăng ký', menuUrl: '/a', px: 2 });
    expect(normalizeShortcutMenu({ Id: '2', MenuName: 'Thu ngân', MenuUrl: '/b' }).menuName).toBe('Thu ngân');
  });

  it('role giữ zt/organizeId để sửa đúng bản ghi', () => {
    const r = normalizeRole({ id: 'r1', name: 'Quản trị', code: 'QT', zt: '1', organizeId: 'org1', px: 1 });
    expect(r).toMatchObject({ id: 'r1', name: 'Quản trị', code: 'QT', zt: '1', organizeId: 'org1' });
  });

  it('cây phẳng parentId + checkedIds chỉ node showcheck', () => {
    const flat = [
      normalizeTreeNode({ id: 'org', parentId: null, text: 'Bệnh viện', showcheck: false }),
      normalizeTreeNode({ id: 'dept', parentId: 'org', text: 'Khoa khám', showcheck: false }),
      normalizeTreeNode({ id: 'u1', parentId: 'dept', text: 'Nguyễn Văn A', value: 'uid1', showcheck: true, checkstate: 1, ex3: 'org' }),
      normalizeTreeNode({ id: 'u2', parentId: 'dept', text: 'Trần Thị B', value: 'uid2', showcheck: true, checkstate: 0, ex3: 'org' }),
      normalizeTreeNode({ id: 'orphan', parentId: 'missing', text: 'Mồ côi', showcheck: true, checkstate: 1 }),
    ];
    const tree = buildTree(flat);
    expect(tree.map((n) => n.id)).toEqual(['org', 'orphan']);
    expect(tree[0]?.children[0]?.children.map((n) => n.id)).toEqual(['u1', 'u2']);
    expect(checkedIds(flat)).toEqual(['u1', 'orphan']);
  });

  it('notice + nhãn trạng thái gốc', () => {
    const n = normalizeNotice({ id: 'n1', title: 'Họp giao ban', sendFrom: '000000', noticeStu: 1 });
    expect(n.title).toBe('Họp giao ban');
    expect(noticeStuLabel(0)).toBe('Chưa gửi');
    expect(noticeStuLabel(1)).toBe('Đã gửi');
    expect(noticeStuLabel(2)).toBe('Đã đọc');
    expect(noticeStuLabel(null)).toBe('—');
  });
});

describe('dot-193 nhật ký SSO', () => {
  it('normalizeSysLogGrid che secret, giữ PublicKeyToken', async () => {
    const { normalizeSysLogGrid } = await import('@/lib/sso-admin-shared');
    const g = normalizeSysLogGrid({ rows: [{ Id: '1', Account: '000000', Result: true, Description: 'password=abc PublicKeyToken=null' }], total: 1, page: 1, records: 1 });
    expect(g.rows[0]?.description).toBe('password=*** PublicKeyToken=null');
    expect(g.records).toBe(1);
  });
});
