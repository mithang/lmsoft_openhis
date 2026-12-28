import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiError, baseBffErrorStatus } from '@/lib/base-api';

/**
 * dot-3069 (web-checker pilot live 76-100, base V2.2 2d92e0555,
 * BUILD_ID PSAnqUSulXSNZc7qm4dEZ): 21/25 PASS, retest 53 + guest100
 * PASS, counts không đổi, Locked=0. FAIL 84/95 Registor_GetRegistorForm
 * 502 NRE khóa ZZFAKE không tồn tại; FAIL 91 Application_AuthAllOrganize
 * 502 (FAIL nghiệp vụ 40004 map 502) + AuthCancelAllOrganize 200
 * Success giả + 4 Combination_* 502 bảng/view vendor vắng
 * (xt_mldz, vw_gb_ypxx/clxx/sfxm — vendor DDL, không sửa nhỏ);
 * FAIL 100 User_Disabled/EnabledAccount 502 cùng lớp 40004 +
 * /api/noi-tru/benh-nhan 502 Sett.API đang tắt theo lệnh một portal.
 * Sửa nhỏ: BFF map 40004 không sub_code -> 400 mọi action (guard
 * sub_code dot-3068 giữ 502), AccessAuthRepo null-guard,
 * AuthCancelAllOrganize kiểm tồn tại như AuthAllOrganize.
 */
describe('dot3069 pilot 76-100 fix', () => {
  it('FAIL nghiệp vụ 40004 không sub_code -> 400 mọi action', () => {
    for (const action of [
      'Application_AuthAllOrganize',
      'User_DisabledAccount',
      'User_EnabledAccount',
      'ProductUnit_DeleteForm',
    ]) {
      expect(
        baseBffErrorStatus(action, new BaseApiError('Không tìm thấy', 40004)),
      ).toBe(400);
    }
  });

  it('40004 kèm sub_code hệ thống/xác thực + lỗi hệ thống giữ 502', () => {
    for (const sub of [
      'IDENTITY_SIG_INVALID',
      'TOKEN_IS_EXPIRED',
      'SYS_GET_ORGANIZATIONAL_FAILURE',
      'ORGANIZE_ID_IS_REQUIRED',
    ]) {
      expect(
        baseBffErrorStatus(
          'User_DisabledAccount',
          new BaseApiError('Lỗi hệ thống', 40004, sub),
        ),
      ).toBe(502);
    }
    expect(
      baseBffErrorStatus(
        'Application_AuthAllOrganize',
        new BaseApiError('Lỗi hệ thống', 20000),
      ),
    ).toBe(502);
    expect(
      baseBffErrorStatus(
        'Application_AuthAllOrganize',
        new BaseApiError('Dữ liệu trả về không đúng định dạng', 'BAD_SCHEMA'),
      ),
    ).toBe(502);
  });

  it('backend: Registor null-guard + AuthCancel kiểm tồn tại', () => {
    const root = join(process.cwd(), '..', '..', '..');
    const repo = readFileSync(
      join(
        root,
        'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Repository/AccessManage/AccessAuthRepo.cs',
      ),
      'utf8',
    );
    expect(repo.match(/if \(ety == null\) return null;/g)).toHaveLength(2);

    const dmn = readFileSync(
      join(
        root,
        'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/DomainServices/SystemManage/SysApplicationDmnService.cs',
      ),
      'utf8',
    );
    const cancel = dmn.slice(dmn.indexOf('AuthCancelAllOrganize'));
    expect(cancel).toContain('Không tìm thấy ứng dụng cần ủy quyền.');
    expect(cancel.indexOf('Sys_Application')).toBeLessThan(
      cancel.indexOf('delete from Sys_OrganizeApplication'),
    );
  });
});
