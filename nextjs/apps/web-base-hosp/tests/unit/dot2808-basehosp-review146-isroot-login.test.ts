import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2808 (review146 slice1, IsRoot login/A211): r145 A346 reset
 * ZZFAKE_ROOT 200 + mở khóa Locked 1->0 nhưng login SSO FAIL.
 * Chẩn đoán read-only: Sys_Log có dòng Login Result=1 (UserLogin
 * thành công, công thức mật khẩu đúng) rồi chết ở
 * BuildLoginStatusOpr TRONG process SSO 5208 — DLL DomainService ở
 * bin SSO còn bản cũ (GetNameByCode NRE khi DepartmentCode NULL),
 * r145 mới deploy bản sửa sang 5333/7001. A211 grid không hiện dòng
 * ZZ vì proc wj_xtrycx WHERE c.zt/d.zt biến LEFT JOIN chức danh
 * thành INNER JOIN, staff ZZ 0 Sys_StaffDuty.
 * Lock: (1) seed khoa ZZFAKE + chức danh ZZFAKE + StaffDuty đảo
 * ngược (seed/cleanup/verify đối xứng, guard chống chiếm, backfill
 * DepartmentCode chỉ dòng marker khi NULL) để login qua được cả
 * DLL SSO cũ và grid A211 hiện dòng; (2) invariant chuỗi login
 * (công thức Revise<->UserLogin<->SSO md5, CheckLogin dựng
 * operator trong process SSO, GetNameByCode null-safe dot-2802)
 * để không ai tưởng A346 200 là login đã thông — deploy SSO 5208
 * là residual parent.
 */
const appRoot = process.cwd();
const repoRoot = join(appRoot, '..', '..', '..');
const seed = readFileSync(
  join(appRoot, 'scripts/fake-seed/seed-zzfake142-root.sql'),
  'utf8',
);
const cleanup = readFileSync(
  join(appRoot, 'scripts/fake-seed/cleanup-zzfake142-root.sql'),
  'utf8',
);
const verify = readFileSync(
  join(appRoot, 'scripts/fake-seed/verify-zzfake142-root.sql'),
  'utf8',
);
const deptSvc = readFileSync(
  join(
    repoRoot,
    'Newtouch.HIS.Center/NewtouchHIS.Base.DomainService/SysManage/SysDepartmentDmnService.cs',
  ),
  'utf8',
);
const userSvc = readFileSync(
  join(
    repoRoot,
    'Newtouch.HIS.Center/NewtouchHIS.Base.DomainService/SysUser/SysUserVDmnService.cs',
  ),
  'utf8',
);
const reviseSvc = readFileSync(
  join(
    repoRoot,
    'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/DomainServices/SystemManage/SysUserDmnService.cs',
  ),
  'utf8',
);
const loginBase = readFileSync(
  join(
    repoRoot,
    'Newtouch.HIS.SSO/NewtouchHIS.Framework.Web/Controllers/LoginBaseController.cs',
  ),
  'utf8',
);
const ssoView = readFileSync(
  join(repoRoot, 'Newtouch.HIS.SSO/HIS.SSO/Views/Login/Index.cshtml'),
  'utf8',
);

const DEPT_ID = '14200000-0000-4000-8000-000000000005';
const DUTY_ID = '14200000-0000-4000-8000-000000000006';
const STAFF_DUTY_ID = '14200000-0000-4000-8000-000000000007';

describe('dot2808 seed khoa/chức danh ZZ cho ZZFAKE_ROOT', () => {
  it('seed tạo Sys_Department ZZFAKE + Sys_Duty ZZFAKE + Sys_StaffDuty marker cố định', () => {
    expect(seed).toContain(DEPT_ID);
    expect(seed).toContain(DUTY_ID);
    expect(seed).toContain(STAFF_DUTY_ID);
    expect(seed).toMatch(/INSERT INTO NewtouchHIS_Base\.dbo\.Sys_Department/);
    expect(seed).toMatch(/INSERT INTO NewtouchHIS_Base\.dbo\.Sys_Duty\b/);
    expect(seed).toMatch(/INSERT INTO NewtouchHIS_Base\.dbo\.Sys_StaffDuty/);
    expect(seed).toMatch(/'ZZFAKE'/);
  });

  it('guard chống chiếm: Code ZZFAKE trùng dòng khác marker thì THROW', () => {
    expect(seed).toMatch(/Sys_Department[\s\S]{0,200}Code = 'ZZFAKE'/);
    expect(seed).toMatch(/Sys_Duty[\s\S]{0,200}Code = 'ZZFAKE'/);
    expect(seed).toMatch(/THROW 5142[0-9]/);
  });

  it('staff seed gắn DepartmentCode ZZFAKE, backfill chỉ dòng marker khi NULL', () => {
    expect(seed).toMatch(/DepartmentCode/);
    expect(seed).toMatch(
      /UPDATE NewtouchHIS_Base\.dbo\.Sys_Staff[\s\S]{0,300}DepartmentCode = 'ZZFAKE'[\s\S]{0,300}DepartmentCode IS NULL/,
    );
    expect(seed).toMatch(/CreatorCode = @account/);
  });

  it('seed vẫn khóa + không cấp role (không nới quyền)', () => {
    expect(seed).toMatch(/'ZZFAKE142-LOCKED-NO-LOGIN'[\s\S]{0,120}'1', 1, NULL/);
    expect(seed).not.toMatch(/INSERT INTO NewtouchHIS_Base\.dbo\.Sys_UserRole/);
  });
});

describe('dot2808 cleanup/verify đối xứng seed', () => {
  it('cleanup xóa đúng 3 dòng marker mới, không xóa ngoài marker', () => {
    expect(cleanup).toContain(DEPT_ID);
    expect(cleanup).toContain(DUTY_ID);
    expect(cleanup).toContain(STAFF_DUTY_ID);
    expect(cleanup).toMatch(/DELETE FROM NewtouchHIS_Base\.dbo\.Sys_StaffDuty/);
    expect(cleanup).toMatch(/DELETE FROM NewtouchHIS_Base\.dbo\.Sys_Duty\b/);
    expect(cleanup).toMatch(/DELETE FROM NewtouchHIS_Base\.dbo\.Sys_Department/);
    expect(cleanup).toMatch(/CreatorCode = 'ZZFAKE_ROOT'/);
    expect(cleanup).toMatch(/dept_left_must_be_0/);
    expect(cleanup).toMatch(/duty_left_must_be_0/);
    expect(cleanup).toMatch(/staff_duty_left_must_be_0/);
  });

  it('verify đếm khoa/chức danh + mô phỏng hiện grid wj_xtrycx', () => {
    expect(verify).toContain(DEPT_ID);
    expect(verify).toContain(DUTY_ID);
    expect(verify).toContain(STAFF_DUTY_ID);
    expect(verify).toMatch(/seed_department/);
    expect(verify).toMatch(/seed_duty/);
    expect(verify).toMatch(/seed_staff_duty/);
    expect(verify).toMatch(/DepartmentCode/);
    expect(verify).toMatch(/wj_xtrycx|grid/i);
  });
});

describe('dot2808 invariant chuỗi login (chẩn đoán r145)', () => {
  it('công thức mật khẩu Revise khớp UserLogin + SSO gửi md5', () => {
    expect(reviseSvc).toMatch(
      /Md5\.md5\(DESEncrypt\.Encrypt\(Md5\.md5\(userPassword, 32\)\.ToLower\(\), secretkey\)/,
    );
    expect(userSvc).toMatch(
      /MD5Encrypt\.Md5\(DESEncrypt\.Encrypt\(login\.Password\.ToLower\(\), user\.UserSecretkey\)/,
    );
    expect(ssoView).toMatch(/password: \$\.md5\(\$password\.val\(\)\)/);
  });

  it('CheckLogin dựng operator trong process SSO (deploy 5208 là residual)', () => {
    expect(loginBase).toMatch(/CheckPwdAsync\(logReq\)/);
    expect(loginBase).toMatch(/_sysUserVDmn\.BuildLoginStatusOpr\(logResult\.Id\)/);
  });

  it('GetNameByCode null-safe + scope OrganizeId (dot-2802 giữ nguyên)', () => {
    const start = deptSvc.indexOf('GetNameByCode');
    const body = deptSvc.slice(start, start + 1500);
    expect(body).toMatch(/IsNullOrWhiteSpace\(code\)/);
    expect(body).toMatch(/p\.Code == code && p\.OrganizeId == orgId/);
    expect(body).toMatch(/result\?\.Name/);
    expect(body).not.toMatch(/return result\.Name/);
  });
});
