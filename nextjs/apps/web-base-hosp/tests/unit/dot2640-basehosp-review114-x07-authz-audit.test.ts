import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { BASE_WRITE_ACTIONS } from '@/lib/base-actions';
import {
  isRootOnlyWriteAction,
  isUserCreateSubmit,
  ROOT_ONLY_WRITE_ACTIONS,
  WRITE_ACTION_AUTHZ_CLASS,
  writeActionAuthzClass,
} from '@/lib/authority';

/**
 * dot-2640 review114 slice2 (X-07 phân quyền action): audit đủ
 * 100 action ghi allowlist vs gốc Web MVC + BFF gate hiện có,
 * ma trận docs/authz-matrix.md. Gốc chỉ gate tường minh
 * ModuleButton (IsRoot, view) và tạo user (gỡ #btnAdd khi không
 * root/administrator) — BFF đã gate cả hai (dot-2405/2553);
 * [HandlerAuthorize] bị comment 6 chỗ, authorizeButton chết,
 * filter toàn cục chỉ kiểm đăng nhập nên 92 action còn lại
 * login-only đúng gốc và là residual tiêu chí nhóm 4 chờ user,
 * không tự bịa gate. Registry WRITE_ACTION_AUTHZ_CLASS bắt mọi
 * action ghi khai lớp phân quyền tường minh (mẫu privilege
 * từng endpoint của OpenMRS/Bahmni): thêm action ghi vào
 * allowlist mà chưa phân loại sẽ đỏ test này thay vì lặng lẽ
 * thành login-only. FAIL-on-base: registry + doc chưa có ở base.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(appRoot, '../../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');
const HOSP_WEB = 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot';

describe('dot-2640 review114 X-07 registry action ghi (101 từ dot-2794)', () => {
  it('registry khớp đúng allowlist ghi: 101/101, không thừa/thiếu', () => {
    expect(Object.keys(BASE_WRITE_ACTIONS)).toHaveLength(101);
    expect(Object.keys(WRITE_ACTION_AUTHZ_CLASS).sort()).toEqual(
      Object.keys(BASE_WRITE_ACTIONS).sort(),
    );
    for (const action of Object.keys(BASE_WRITE_ACTIONS)) {
      expect(writeActionAuthzClass(action), action).toBeDefined();
    }
    // Action chưa khai/chưa allowlist không được suy ra lớp quyền.
    expect(writeActionAuthzClass('User_SubmitRevisePassword')).toBeUndefined();
    expect(writeActionAuthzClass('constructor')).toBeUndefined();
    expect(writeActionAuthzClass('')).toBeUndefined();
  });

  it('số lượng từng lớp đúng audit: 5/1/1/1/20/13/60 = 101 (dot-2794 +Staff_FileUpLoad org-structure)', () => {
    const counts = new Map<string, number>();
    for (const cls of Object.values(WRITE_ACTION_AUTHZ_CLASS)) {
      counts.set(cls, (counts.get(cls) ?? 0) + 1);
    }
    expect(Object.fromEntries(counts)).toEqual({
      'root-only': 5,
      'admin-create-branch': 1,
      self: 1,
      'export-login': 1,
      'admin-only-sensitive-identity': 20,
      'login-only-org-structure': 13,
      'login-only-master-data': 60,
    });
  });

  it('lớp gate tường minh khớp đúng gate BFF hiện có, không lệch', () => {
    const rootOnly = Object.entries(WRITE_ACTION_AUTHZ_CLASS)
      .filter(([, cls]) => cls === 'root-only')
      .map(([action]) => action)
      .sort();
    expect(rootOnly).toEqual([...ROOT_ONLY_WRITE_ACTIONS].sort());
    for (const action of rootOnly) {
      expect(isRootOnlyWriteAction(action)).toBe(true);
    }
    // Nhánh admin-create duy nhất là User_SubmitForm tạo mới;
    // sửa có khóa không thuộc gate như nút Sửa gốc.
    expect(writeActionAuthzClass('User_SubmitForm')).toBe(
      'admin-create-branch',
    );
    expect(isUserCreateSubmit('User_SubmitForm', {})).toBe(true);
    expect(
      isUserCreateSubmit('User_SubmitForm', { keyValue: 'u1' }),
    ).toBe(false);
    expect(writeActionAuthzClass('User_SubmitPersonalPassword')).toBe('self');
    expect(writeActionAuthzClass('Staff_OutpatientExport')).toBe(
      'export-login',
    );
    // Nhóm nhạy cảm nhất phải nằm ở lớp residual, không lẫn
    // master-data: đổi vai trò/khóa tài khoản/cấu hình/cấp quyền.
    for (const action of [
      'Role_SubmitForm',
      'Role_SubmitRoleUser',
      'User_UpdateUserRole',
      'User_DisabledAccount',
      'User_EnabledAccount',
      'SysGlobalConfig_SubmitForm',
      'Registor_SubmitForm',
      'Application_AuthAllOrganize',
      'Module_DeleteForm',
      'Organize_DeleteForm',
    ]) {
      expect(writeActionAuthzClass(action), action).toBe(
        'admin-only-sensitive-identity',
      );
    }
  });

  it('base-bff vẫn nối cả hai gate + chặn A346, thứ tự sau allowlist', () => {
    const bff = readApp('src/lib/base-bff.ts');
    expect(bff).toContain('isRootOnlyWriteAction(action)');
    expect(bff).toContain('FORBIDDEN_ROOT_ONLY');
    expect(bff).toContain('isUserCreateSubmit(action, rawInput)');
    expect(bff).toContain('FORBIDDEN_ADMIN_ONLY');
    expect(bff).toContain('isAdminOnlyWriteAction(action)');
    expect(bff).toContain('FORBIDDEN_ROOT_TARGET');
    expect(bff.indexOf('Object.hasOwn(allowlist, action)')).toBeLessThan(
      bff.indexOf('isRootOnlyWriteAction(action)'),
    );
  });
});

describe('dot-2640 bằng chứng gốc Web MVC còn đúng', () => {
  it('filter toàn cục chỉ đăng nhập; HandlerAuthorize không active', () => {
    const program = readRepo(`${HOSP_WEB}/Program.cs`);
    expect(program).toContain('FrameworkAuthorizationFilter');
    const filter = readRepo(
      'Newtouch.HIS.SSO/NewtouchHIS.Lib.Framework/Filter/FrameworkAuthorizationFilter.cs',
    );
    expect(filter).not.toContain('IsRoot');
    expect(filter).not.toContain('RoleIdList');
    // 5 action allowlist + SubmitRevisePassword: attribute bị
    // comment, không action nào mang [HandlerAuthorize] active.
    for (const rel of [
      'Controllers/Sys/ModuleController.cs',
      'Controllers/Sys/OrganizeController.cs',
      'Controllers/Sys/RoleController.cs',
    ]) {
      const src = readRepo(`${HOSP_WEB}/${rel}`);
      expect(src, rel).toContain('//[HandlerAuthorize]');
      expect(src.replaceAll('//[HandlerAuthorize]', ''), rel).not.toContain(
        '[HandlerAuthorize]',
      );
    }
    const user = readRepo(`${HOSP_WEB}/Controllers/Sys/UserController.cs`);
    expect(user.match(/\/\/\[HandlerAuthorize\]/g)).toHaveLength(3);
    expect(user.replaceAll('//[HandlerAuthorize]', '')).not.toContain(
      '[HandlerAuthorize]',
    );
  });

  it('gate view gốc duy nhất: ModuleButton IsRoot + User gỡ #btnAdd', () => {
    const moduleButton = readRepo(`${HOSP_WEB}/Views/ModuleButton/Index.cshtml`);
    expect(moduleButton).toContain('OperatorProvider.GetCurrent().IsRoot');
    const userIndex = readRepo(`${HOSP_WEB}/Views/User/Index.cshtml`);
    expect(userIndex).toContain('!opr.IsRoot && !opr.IsAdministrator');
    expect(userIndex).toContain("$('#btnAdd').remove()");
    // authorize="yes" là cơ chế chết: authorizeButton bị comment.
    const clients = readRepo(`${HOSP_WEB}/Controllers/ClientsDataController.cs`);
    expect(clients).toContain('//authorizeButton = this.GetMenuButtonList()');
  });

  it('ma trận doc đủ 101 dòng, residual chờ user, không tự promote', () => {
    const doc = readApp('docs/authz-matrix.md');
    const rows = doc.match(/^\| \d+ \| `/gm) ?? [];
    expect(rows).toHaveLength(101);
    for (const action of Object.keys(BASE_WRITE_ACTIONS)) {
      expect(doc, action).toContain(`\`${action}\``);
    }
    expect(doc).toContain('101/101 đã phân loại');
    expect(doc).toContain('73 login-only còn lại');
    expect(doc).toContain('chờ user');
    expect(doc).toContain('không tự promote X-07');
    expect(doc).toContain('A346');
  });
});
