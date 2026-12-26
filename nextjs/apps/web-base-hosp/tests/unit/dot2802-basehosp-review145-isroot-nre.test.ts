import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2802 (review145 slice1, A346/IsRoot): admin reset mật khẩu
 * ZZFAKE_ROOT (Locked=1, roles=0, staff DepartmentCode=NULL) bị
 * 502 AUTHORITY_UNAVAILABLE vì BFF resolveUserRootFlag enrich
 * BuildLoginStatusOpr và backend NRE: SysDepartmentDmnService
 * (Center) GetNameByCode deref result.Name không null-check,
 * bỏ qua orgId. Bản twin Infrastructure SysDepartmentRepo đã
 * null-guard + scope OrganizeId. Lock: Center phải khớp twin;
 * BuildLoginStatusOpr không NRE khi staffList/roleList/logEntity
 * null và không cấp IsRoot/admin cho user khóa/không role
 * (fail-closed giữ nguyên, BFF không đổi).
 */
const repoRoot = join(process.cwd(), '..', '..', '..');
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

function methodBody(src: string, marker: string): string {
  const start = src.indexOf(marker);
  expect(start, `marker ${marker}`).toBeGreaterThanOrEqual(0);
  return src.slice(start, start + 4000);
}

describe('dot2802 GetNameByCode Center null-safe + scope cơ sở', () => {
  const body = methodBody(deptSvc, 'GetNameByCode');

  it('code/org trắng trả null thay vì truy vấn rồi NRE', () => {
    expect(body).toMatch(/IsNullOrWhiteSpace\(code\)/);
    expect(body).toMatch(/IsNullOrWhiteSpace\(orgId\)/);
    expect(body).toMatch(/return null/);
  });

  it('query scope đúng OrganizeId và deref null-safe', () => {
    expect(body).toMatch(/p\.Code == code && p\.OrganizeId == orgId/);
    expect(body).toMatch(/result\?\.Name/);
    expect(body).not.toMatch(/return result\.Name/);
  });
});

describe('dot2802 BuildLoginStatusOpr không NRE, không nới quyền', () => {
  const body = methodBody(
    userSvc,
    'BuildLoginStatusOpr(SysUserVEntity userEntity',
  );

  it('staffList null được chuẩn hóa trước Count/Where', () => {
    expect(body).toMatch(/staffList \?\?=/);
  });

  it('roleList null không làm NRE Select/Any', () => {
    expect(body).toMatch(/roleList \?\?/);
  });

  it('logEntity null không NRE khi ghi log fields', () => {
    expect(body).toMatch(/if \(logEntity != null\)/);
  });

  it('không cấp IsRoot và admin chỉ cho account admin như cũ', () => {
    expect(body).not.toMatch(/IsRoot\s*=\s*true/);
    expect(body).toMatch(/userEntity\.Account == "admin"/);
  });
});
