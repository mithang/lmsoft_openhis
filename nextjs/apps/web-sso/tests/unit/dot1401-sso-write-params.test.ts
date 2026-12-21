import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildSsoAdminData } from '@/lib/sso-admin';
import { delApplication } from '@/lib/manage-api';

/**
 * dot-1401 — rà write-action params web-sso đối chiếu BaseAPI
 * api/ssoadmin/* (SsoAdminController DTO) + gốc .NET SSO + AppManage.
 * Ba lỗi chắc chắn đã sửa, khóa discriminating tại đây:
 * (1) GetRoleList: userId đích bị identity operator ghi đè -> cây vai trò
 *     hiện vai trò operator, UpdateUserRole ghi tập sai cho user đích.
 * (2) UserRoles thiếu orgId/organizeId của dòng user (gốc row.OrganizeId)
 *     -> backend fallback tổ chức operator, role tổ chức khác bị lọc im lặng.
 * (3) DelApplication chỉ check appId trong khi DelAuthApp Require AuthId.
 * Các write còn lại (SubmitMenuForm/DeleteMenuForm/SubmitMenuSync/
 * SubmitRoleForm/DeleteRoleForm/SubmitRoleUser/SaveShortcutMenu/
 * NoticeStuRead/AddApplication) khớp tên param DTO backend — khóa tĩnh
 * tên khóa payload để đổi tên là đỏ.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const src = (rel: string) => readFileSync(join(appRoot, 'src', rel), 'utf8');

const OPERATOR = {
  userCode: '000000', userId: 'operator-id', staffId: 's1',
  topOrganizeId: 'org-top', roleIdList: ['r1'], isAdministrator: true,
};

describe('dot1401 GetRoleList userId đích không bị identity ghi đè', () => {
  it('giữ userId đích, các trường danh tính khác vẫn của operator', () => {
    const data = buildSsoAdminData(OPERATOR, 'GetRoleList', {
      userId: 'target-id', orgId: 'org-child', userCode: 'gia-mao', isRoot: true,
    });
    expect(data.userId).toBe('target-id');
    expect(data.orgId).toBe('org-child');
    expect(data.userCode).toBe('000000');
    expect(data.isRoot).toBe(false);
    expect(data.isAdministrator).toBe(true);
    expect(data.topOrganizeId).toBe('org-top');
  });

  it('action khác: userId trong params vẫn bị identity operator ghi đè', () => {
    for (const action of ['UpdateUserRole', 'GetTreeGridJson', 'SubmitRoleUser'] as const) {
      const data = buildSsoAdminData(OPERATOR, action, { userId: 'target-id' });
      expect(data.userId, action).toBe('operator-id');
    }
  });

  it('GetRoleList userId không phải string thì không nhận từ browser', () => {
    const data = buildSsoAdminData(OPERATOR, 'GetRoleList', { userId: ['target-id'] });
    expect(data.userId).toBe('operator-id');
  });
});

describe('dot1401 UserRoles gửi tổ chức của người dùng đích', () => {
  const text = src('app/quan-tri/nguoi-dung/vai-tro/UserRolesClient.tsx');
  it('normalize giữ organizeId từ dòng GetUserGridJson', () => {
    expect(text).toContain("organizeId: pick('organizeId', 'OrganizeId')");
  });
  it('GetRoleList gửi orgId + UpdateUserRole gửi organizeId của user đích', () => {
    expect(text).toContain("'GetRoleList', { userId: u.userId, orgId: u.organizeId }");
    expect(text).toContain('organizeId: selectedUser.organizeId');
    expect(text).toContain('keyValue: selectedUser.userId');
    expect(text).toContain('roleList: [...checked]');
  });
  it('chặn user chưa có OrganizeId như gốc btn_roles', () => {
    expect(text).toContain('Vui lòng liên kết nhân viên cho người dùng trước');
  });
});

describe('dot1401 DelApplication Require AuthId như DelAuthApp backend', () => {
  it('thiếu authId -> lỗi tiếng Việt trước khi gọi upstream', async () => {
    await expect(delApplication({ appId: 'HIS.X', appName: 'X' }, {}))
      .rejects.toThrow('Thiếu mã ủy quyền của ứng dụng cần xóa');
    await expect(delApplication({ appId: 'HIS.X', appName: 'X', authId: '  ' }, {}))
      .rejects.toThrow('Thiếu mã ủy quyền của ứng dụng cần xóa');
  });
});

describe('dot1401 khóa tên param các write còn lại khớp DTO backend', () => {
  it('menu: SubmitMenuForm/DeleteMenuForm/SubmitMenuSync', () => {
    const menu = src('app/quan-tri/menu/MenuWriteClient.tsx');
    expect(menu).toContain("'SubmitMenuForm', {");
    expect(menu).toContain('keyValue: form.id');
    expect(menu).toContain('module: {');
    expect(menu).toContain("zt: form.zt ? 'true' : 'false'");
    expect(menu).toContain("'DeleteMenuForm', { keyValue: form.id }");
    const sync = src('app/quan-tri/menu/dong-bo/MenuSyncClient.tsx');
    expect(sync).toContain("'SubmitMenuSync', {");
    expect(sync).toContain('parentMenu: parentMenu || null');
    expect(sync).toContain('parentMenuId: parentMenuId || null');
    expect(sync).toContain('fromAppId: appId');
  });

  it('role: SubmitRoleForm/DeleteRoleForm/SubmitRoleUser', () => {
    const role = src('app/quan-tri/vai-tro/RoleClient.tsx');
    expect(role).toContain("'SubmitRoleForm', {");
    expect(role).toContain("permissionIds: [...permChecked].join(',')");
    expect(role).toContain('role: {');
    expect(role).toContain("'DeleteRoleForm', { keyValue: role.id }");
    expect(role).toContain("'SubmitRoleUser', { roleId: selected.id, userList }");
    expect(role).toContain('({ First: n.value, Second: n.ex3 })');
  });

  it('shortcut/notice/apps', () => {
    const ws = src('app/workspace/WorkspaceClient.tsx');
    expect(ws).toContain("'SaveShortcutMenu', {");
    expect(ws).toContain('MenuName: menuName, returnUrl, AppId: appId || null');
    const notice = src('app/quan-tri/thong-bao/NoticeClient.tsx');
    expect(notice).toContain("'NoticeStuRead', { keyValue: id }");
    const apps = src('app/quan-tri/ung-dung/AppsClient.tsx');
    expect(apps).toContain("'AddApplication', { ...appForm }");
    expect(apps).toContain('authId: app.authId');
    const manage = src('lib/manage-api.ts');
    expect(manage).toContain('AuthId: app.authId');
    expect(manage).toContain('AppId: app.appId.trim()');
    expect(manage).toContain('AuthType: app.authType ?? 1');
  });
});
