import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2805 (review145 slice4 X-21): họ còn lại sau dot-2799
 * (Antibiotic banner-only 6/6 -> 0/6) là lỗi "lưu/mở chọn bị
 * chặn vì dữ liệu đích chưa nạp/rỗng/blocked" ở 7 bề mặt
 * (11 instance: UserRelations/StaffRelations mỗi bề mặt 3 mục):
 * PermissionTreeClient + DeptWardClient nút đã mở (dot-2623)
 * nhưng lỗi chưa nạp chỉ banner/inline cạnh nút, không focus
 * panel đích, nút/panel không aria-describedby tới lỗi;
 * RoleClient bước 2 + ApplicationOrganizeAuth +
 * UserRelationsClient + StaffRelationsClient + RoleUsersPanel
 * còn khóa nút lưu/mở chọn bằng disabled vì prerequisite
 * (canSave/canOpenSelector) nên bàn phím/screen reader không
 * tới được nút để biết vì sao chưa lưu được, nhánh lỗi
 * fail-closed trong handler không tới được (WCAG 3.3.1/4.1.3,
 * GOV.UK/NHS không khóa nút gửi vì thiếu dữ liệu).
 *
 * Nghiên cứu pattern: GOV.UK/NHS error pattern + APG status/
 * disclosure, tiền lệ portal dot-2623 (Permission/DeptWard mở
 * nút), ModuleButton failField dot-2685, Antibiotic panel
 * focus dot-2799. Senior UI/UX tự approve: nút chỉ disabled
 * khi đang lưu/đang tải danh sách chọn cấp trên; bấm khi bị
 * chặn thì lỗi inline gắn panel (banner cũ giữ ở
 * Permission/Role/AppOrg để không announce trùng, inline là
 * đích aria-describedby), panel/section tabIndex={-1} nhận
 * focus, nút aria-describedby có điều kiện tới lỗi, xóa lỗi
 * khi dữ liệu nạp xong/đổi lựa chọn. Fail-closed POST giữ
 * nguyên tuyệt đối: chưa nạp/rỗng/blocked vẫn không gửi ghi.
 * Mẫu số con: bề mặt trọn inline+focus+describedby 0/7 ->
 * 7/7 (11/11 instance); bề mặt khóa nút vì prerequisite
 * 5/7 -> 0/7; banner-only/chưa gắn panel 2/7 -> 0/7.
 * Residual: Shell aside (parent), registry live vẫn 0/136 —
 * sửa tĩnh không tính lượt live, X-21 giữ PARTIAL.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const permission = read('src/app/to-chuc/phan-quyen/PermissionTreeClient.tsx');
const deptWard = read('src/app/to-chuc/khoa-phong/DeptWardClient.tsx');
const role = read('src/app/to-chuc/vai-tro/RoleClient.tsx');
const appOrg = read('src/app/to-chuc/ung-dung/ApplicationOrganizeAuth.tsx');
const userRel = read('src/app/to-chuc/nguoi-dung/UserRelationsClient.tsx');
const staffRel = read('src/app/to-chuc/nhan-vien/StaffRelationsClient.tsx');
const roleUsers = read('src/app/to-chuc/vai-tro/RoleUsersPanel.tsx');
const coverage = read('docs/x21-live-coverage.md');
const denominators = read('docs/x-coverage-denominators.md');

describe('dot-2805 X-21 lưu bị chặn chưa nạp: inline + focus panel + describedby (7 bề mặt)', () => {
  it('PermissionTreeClient: chưa nạp cây lỗi inline gắn region + focus + nút describedby, banner cũ giữ', () => {
    expect(permission).toContain('const [treeSaveError, setTreeSaveError]');
    expect(permission).toContain(
      "setError('Chưa tải xong cây quyền, chưa lưu được để tránh xóa quyền hiện tại.')",
    );
    expect(permission).toContain('setTreeSaveError(true);');
    expect(permission).toContain(
      "document.getElementById('permission-tree-region')?.focus()",
    );
    expect(permission).toContain('id="permission-tree-region"');
    expect(permission).toContain(
      "aria-describedby={treeSaveError ? 'permission-tree-save-error' : undefined}",
    );
    expect(permission).toContain('id="permission-tree-save-error"');
    expect(permission).toContain('disabled={saving || loadingRoles}');
    expect(permission).toContain('setTreeSaveError(false)');
  });

  it('DeptWardClient: chưa nạp/rỗng khu lỗi inline có id + focus region + nút describedby', () => {
    expect(deptWard).toContain('const [wardBlockedError, setWardBlockedError]');
    expect(deptWard).toContain('setWardBlockedError(true);');
    expect(deptWard).toContain(
      "document.getElementById('dept-ward-panel-region')?.focus()",
    );
    expect(deptWard).toContain('id="dept-ward-panel-region"');
    expect(deptWard).toContain(
      "aria-describedby={wardBlockedError ? 'dept-ward-save-error' : undefined}",
    );
    expect(deptWard).toContain('id="dept-ward-save-error"');
    expect(deptWard).toContain(
      "aria-describedby={saveError ? 'dept-ward-save-error' : undefined}",
    );
    expect(deptWard).toContain('disabled={saving || depts === null}');
  });

  it('RoleClient bước 2: Hoàn thành không khóa vì cây chưa nạp, bấm thì lỗi inline + focus panel', () => {
    expect(role).not.toContain('disabled={!canSave}');
    expect(role).toContain('const [treeSaveError, setTreeSaveError]');
    expect(role).toContain('setTreeSaveError(true);');
    expect(role).toContain("document.getElementById('role-form-panel')?.focus()");
    expect(role).toContain(
      "aria-describedby={treeSaveError ? 'role-tree-save-error' : undefined}",
    );
    expect(role).toContain('id="role-tree-save-error"');
    // Fail-closed giữ: nhánh chặn vẫn trước POST Role_SubmitForm.
    expect(role.indexOf('setTreeSaveError(true);')).toBeLessThan(
      role.indexOf("action: 'Role_SubmitForm'"),
    );
  });

  it('ApplicationOrganizeAuth: Lưu/ủy quyền tất cả không khóa vì chưa chọn/chưa nạp/rỗng chọn', () => {
    expect(appOrg).not.toContain('disabled={!canSave || loadingApps}');
    expect(appOrg).not.toContain('disabled={!appId || saving || loadingApps || loadingOrgs}');
    expect(appOrg).toContain('const [orgBlockedError, setOrgBlockedError]');
    expect(appOrg).toContain('function failOrgBlocked()');
    expect(appOrg).toContain(
      "document.getElementById('auth-org-region')?.focus()",
    );
    expect(appOrg).toContain('id="auth-org-region"');
    expect(appOrg).toContain(
      "aria-describedby={orgBlockedError ? 'auth-org-blocked-error' : undefined}",
    );
    expect(appOrg).toContain('id="auth-org-blocked-error"');
    expect(appOrg).toContain('disabled={saving || loadingApps}');
  });

  it('UserRelationsClient (3 mục): nút lưu không khóa vì chưa nạp/rỗng/blocked, lỗi inline + focus section', () => {
    expect(userRel).not.toContain('disabled={!canSave}');
    expect(userRel).toContain('const [blockedError, setBlockedError]');
    expect(userRel).toContain('setBlockedError(true);');
    expect(userRel).toContain('id={`user-relation-${kind}-panel`}');
    expect(userRel).toContain(
      'document.getElementById(`user-relation-${kind}-panel`)?.focus()',
    );
    expect(userRel).toContain('id={`user-relation-${kind}-save-error`}');
    expect(userRel).toContain(
      'aria-describedby={saveError ? `user-relation-${kind}-save-error` : undefined}',
    );
    expect(userRel).toContain('disabled={saving}');
  });

  it('StaffRelationsClient (3 mục): nút lưu không khóa vì chưa nạp/rỗng, lỗi inline + focus section', () => {
    expect(staffRel).not.toContain('disabled={!canSave}');
    expect(staffRel).toContain('const [blockedError, setBlockedError]');
    expect(staffRel).toContain('setBlockedError(true);');
    expect(staffRel).toContain('id={`staff-relation-${kind}-panel`}');
    expect(staffRel).toContain(
      'document.getElementById(`staff-relation-${kind}-panel`)?.focus()',
    );
    expect(staffRel).toContain('id={`staff-relation-${kind}-save-error`}');
    expect(staffRel).toContain(
      'aria-describedby={saveError ? `staff-relation-${kind}-save-error` : undefined}',
    );
    expect(staffRel).toContain('disabled={saving}');
  });

  it('RoleUsersPanel: Chọn người dùng không khóa vì blocked/chưa nạp/rỗng, lỗi inline + focus panel', () => {
    expect(roleUsers).not.toContain('disabled={!canOpenSelector}');
    expect(roleUsers).toContain('const [blockedError, setBlockedError]');
    expect(roleUsers).toContain('setBlockedError(true);');
    expect(roleUsers).toContain(
      "document.getElementById('role-users-panel')?.focus()",
    );
    expect(roleUsers).toContain(
      "aria-describedby={blockedError ? 'role-users-blocked-error' : undefined}",
    );
    expect(roleUsers).toContain('id="role-users-blocked-error"');
    expect(roleUsers).toContain('disabled={saving}');
  });

  it('registry mẫu số ghi dot-2805 0/7 -> 7/7, khóa nút 5/7 -> 0/7, live vẫn 0/136', () => {
    expect(coverage).toContain('dot-2805');
    expect(coverage).toContain('0/7 -> 7/7');
    expect(coverage).toContain('0/136');
    expect(denominators).toContain('dot-2805');
    expect(denominators).toContain('7/7');
  });
});
