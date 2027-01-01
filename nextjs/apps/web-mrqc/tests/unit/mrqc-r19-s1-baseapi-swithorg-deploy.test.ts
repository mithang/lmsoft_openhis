import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 19 S1: deploy BaseAPI chứa endpoint SwithOrg (vòng 18 xây)
 * lên cổng 7001. Trước deploy, DLL đang chạy (bản cũ) trả 404 cho
 * POST /api/login/SwithOrg; sau deploy trả envelope xác thực token
 * thất bại (HttpStatus 401 trong body, cùng mẫu BuildLoginStatusOpr)
 * và swagger liệt kê SwithOrg. Bằng chứng live ghi ở
 * docs/round19-s1-baseapi-swithorg-deploy.md.
 *
 * Guard này khóa hợp đồng source để lần publish sau không mất
 * endpoint: route POST đúng tên gốc SwithOrg, không AllowAnonymous,
 * validate UserId/DstnOrgId, dựng operator theo cơ sở đích qua
 * BuildLoginStatusOpr(userId, dstnOrgId), từ chối khi operator
 * không thuộc cơ sở đích và tắt NeedChooseOrgFlag khi thành công.
 */
const root = join(process.cwd(), '..', '..', '..');
const loginController = readFileSync(
  join(root, 'Newtouch.HIS.SSO/HIS.BaseAPI/Controllers/LoginController.cs'),
  'utf8',
);
const loginBo = readFileSync(
  join(root, 'Newtouch.HIS.Center/NewtouchHIS.Base.Domain/BusinessObjects/LoginBO.cs'),
  'utf8',
);

function swithOrgBlock(): string {
  const start = loginController.indexOf('[Route("SwithOrg")]');
  expect(start).toBeGreaterThanOrEqual(0);
  const end = loginController.indexOf('[Route("GetUserInfo")]', start);
  expect(end).toBeGreaterThan(start);
  return loginController.slice(start, end);
}

describe('mrqc-r19-s1 BaseAPI SwithOrg deploy guard', () => {
  it('endpoint POST api/login/SwithOrg tồn tại, cần JWT (không AllowAnonymous)', () => {
    const block = swithOrgBlock();
    expect(loginController).toContain('[Route("api/login")]');
    expect(block).toContain('[HttpPost]');
    expect(block).toContain('SwithOrgAsync(Request<SwithOrgBO> request)');
    expect(block).not.toContain('AllowAnonymous');
  });

  it('validate thiếu UserId/DstnOrgId và từ chối operator lệch cơ sở đích', () => {
    const block = swithOrgBlock();
    expect(block).toContain('string.IsNullOrWhiteSpace(request.Data.UserId)');
    expect(block).toContain('string.IsNullOrWhiteSpace(request.Data.DstnOrgId)');
    expect(block).toContain(
      'BuildLoginStatusOpr(request.Data.UserId.Trim(), dstnOrgId)',
    );
    expect(block).toContain('userOpr.OrganizeId, dstnOrgId');
    expect(block).toContain('userOpr.NeedChooseOrgFlag = false');
  });

  it('SwithOrgBO có đúng UserId + DstnOrgId bắt buộc', () => {
    expect(loginBo).toContain('class SwithOrgBO');
    expect(loginBo).toContain('public string UserId { get; set; }');
    expect(loginBo).toContain('public string DstnOrgId { get; set; }');
  });
});
