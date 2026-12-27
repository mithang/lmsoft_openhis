import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2894 review159 slice1 X-26 backend audit: cờ
 * MustChangePassword phải đi hết cả hai đường sau dot-2887
 * BFF enrich — (1) BuildLoginStatusOpr/BaseAPI: UserLogin ->
 * CheckPwd DTO + operator enrich đọc DB; (2) SSO/AuthCenter/
 * Manage: SSO web BuildLoginStatusOpr -> Redis operator,
 * AuthCenter UserLogin JWT, GetUserInfo/UserIdentity.
 * Registry source-scan khóa từng mắt xích; mắt xích nào rớt
 * cờ (DTO không khai / copy tay không gán) test đỏ.
 * Không login/DB/deploy thật.
 */

const root = join(process.cwd(), '..', '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

describe('dot-2894 X-26 đường 1 BuildLoginStatusOpr/BaseAPI', () => {
  it('UserLogin + BuildLoginStatusOpr đọc cờ DB vào entity/operator', () => {
    const svc = read(
      'Newtouch.HIS.Center/NewtouchHIS.Base.DomainService/SysUser/SysUserVDmnService.cs',
    );
    expect(svc).toContain('MustChangePassword = mustChange');
    expect(svc).toContain(
      'MustChangePassword = await GetMustChangePasswordAsync(userEntity.Id)',
    );
  });

  it('CheckPwd copy tay giữ cờ; OperatorModel/SysUserVEntity khai cờ', () => {
    const login = read('Newtouch.HIS.SSO/HIS.BaseAPI/Controllers/LoginController.cs');
    expect(login).toContain('MustChangePassword=logResult.Data.MustChangePassword');
    expect(login).toContain('BuildLoginStatusOpr(request.Data)');
    expect(
      read('Newtouch.HIS.Lib/NewtouchHIS.Lib.Base/Model/Authentication/OperatorModel.cs'),
    ).toContain('public bool MustChangePassword');
    expect(
      read('Newtouch.HIS.Center/NewtouchHIS.Base.Domain/Entity/SysUser/SysUserVEntity.cs'),
    ).toContain('public bool? MustChangePassword');
  });
});

describe('dot-2894 X-26 đường 2 SSO/AuthCenter/Manage', () => {
  it('SSO web: operator từ BuildLoginStatusOpr vào Redis nguyên OperatorModel', () => {
    const sso = read(
      'Newtouch.HIS.SSO/NewtouchHIS.Framework.Web/Controllers/LoginBaseController.cs',
    );
    expect(sso).toContain('BuildLoginStatusOpr(logResult.Id)');
    expect(sso).toContain('OperatorProvider.AddCurrent(userOpr)');
  });

  it('AuthCenter UserLogin: JWTToken DTO khai cờ và controller gán từ login result', () => {
    const dto = read(
      'Newtouch.HIS.Lib/NewtouchHIS.Lib.Base/Model/Interface/JWTTokenRequest.cs',
    );
    expect(dto).toMatch(/class JWTToken[\s\S]*?MustChangePassword/);
    const auth = read(
      'Newtouch.HIS.Center/NewtouchHIS.AuthenticationCenter/Controllers/LoginController.cs',
    );
    expect(auth).toContain('MustChangePassword');
    expect(auth).toContain('logResult.Data.MustChangePassword');
  });

  it('GetUserInfo: UserIdentity khai cờ và GetUserDataCache gán từ operator Redis', () => {
    expect(
      read('Newtouch.HIS.Lib/NewtouchHIS.Lib.Base/Model/Authentication/UserIdentity.cs'),
    ).toContain('MustChangePassword');
    const cache = read(
      'Newtouch.HIS.Center/NewtouchHIS.Base.DomainService/SysManage/SysCacheDmnService.cs',
    );
    expect(cache).toContain('MustChangePassword = jObj.MustChangePassword');
  });
});
