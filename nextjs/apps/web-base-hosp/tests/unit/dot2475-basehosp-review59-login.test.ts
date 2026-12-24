import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import {
  normalizeOperator,
  resolveAdoptTarget,
  validateSsoToken,
} from '@/lib/sso-adopt';
import { POST as loginPOST } from '@/app/api/auth/login/route';
import { resolveSsoLoginUrl } from '@/lib/login-target';

/**
 * dot-2475 review59 slice3 — Login A093/A095/A096/A097 + session X-04/X-05.
 * Đối chiếu LoginController gốc (HOSP.Web) + LoginBaseController:
 * - A097 UALogin: access_token IsNullOrWhiteSpace -> Login; Redis JSON
 *   OperatorModel, SIDELINED/từ chối, UserId VÀ UserCode đều
 *   IsNullOrWhiteSpace -> Login; returnUrl chỉ Url.IsLocalUrl.
 * - A096 ReturnSSOHome / A093 GetWebClientIp / A095 OprBeforeSave: xem
 *   report — không tạo auth/endpoint mới; phần sửa được ở Next là đích
 *   `next` sau login trực tiếp + URL SSO hiển thị phải fail-closed như
 *   resolveAdoptTarget của sso-adopt (LoginForm trước đây push thẳng
 *   searchParams.next chưa kiểm — open-redirect).
 */
const mocks = vi.hoisted(() => ({ checkPwd: vi.fn() }));
vi.mock('@/lib/baseapi', () => ({ checkPwd: mocks.checkPwd }));

function redisOperator(partial: Record<string, unknown> = {}): string {
  return JSON.stringify({
    UserId: 'user-1',
    StaffId: null,
    UserCode: '000000',
    rygh: null,
    UserName: 'Quan tri',
    DepartmentCode: null,
    yfbmCodeList: null,
    RoleIdList: ['role-1'],
    RoleCodeList: null,
    IsHospAdministrator: false,
    IsAdministrator: true,
    IsRoot: false,
    LoginIPAddress: '127.0.0.1',
    LoginIPAddressName: null,
    TopOrganizeId: 'org-1',
    OrganizeId: 'org-1',
    AppId: 'HOSP',
    DepartmentName: null,
    NeedChooseOrgFlag: false,
    ...partial,
  });
}

describe('dot2475 A097 validateSsoToken — whitespace như IsNullOrWhiteSpace gốc', () => {
  it('token toàn khoảng trắng -> null, không chạm Redis', async () => {
    const get = vi.fn();
    expect(await validateSsoToken('   ', { get, expire: vi.fn() })).toBeNull();
    expect(await validateSsoToken('\t\n', { get, expire: vi.fn() })).toBeNull();
    expect(get).not.toHaveBeenCalled();
  });

  it('UserId + UserCode đều toàn khoảng trắng -> null, không refresh TTL', async () => {
    const expire = vi.fn();
    const op = await validateSsoToken('tok', {
      get: vi.fn().mockResolvedValue(redisOperator({ UserId: ' ', UserCode: '\t' })),
      expire,
    });
    expect(op).toBeNull();
    expect(expire).not.toHaveBeenCalled();
  });

  it('một danh tính khoảng trắng, một hợp lệ -> qua, field trắng thành null', async () => {
    const op = await validateSsoToken('tok', {
      get: vi.fn().mockResolvedValue(
        redisOperator({ UserId: '  ', TopOrganizeId: ' ', OrganizeId: 'org-1' }),
      ),
      expire: vi.fn().mockResolvedValue(1),
    });
    expect(op?.userCode).toBe('000000');
    expect(op?.userId).toBeNull();
    expect(op?.topOrganizeId).toBeNull();
  });

  it('raw Redis toàn khoảng trắng / SIDELINED kèm khoảng trắng -> null', async () => {
    for (const raw of ['   ', ' SIDELINED ', 'SIDELINED\n']) {
      const expire = vi.fn();
      expect(
        await validateSsoToken('tok', { get: vi.fn().mockResolvedValue(raw), expire }),
      ).toBeNull();
      expect(expire).not.toHaveBeenCalled();
    }
  });
});

describe('dot2475 A097 normalizeOperator — typed fail-closed, không nuốt sai kiểu', () => {
  it('phiên Redis đúng kiểu Newtonsoft vẫn qua nguyên vẹn', () => {
    const op = normalizeOperator(JSON.parse(redisOperator()));
    expect(op?.userCode).toBe('000000');
    expect(op?.roleIdList).toEqual(['role-1']);
    expect(op?.isAdministrator).toBe(true);
    expect(op?.isRoot).toBe(false);
  });

  it('field có mặt nhưng sai kiểu -> reject cả operator (không drop âm thầm)', () => {
    const bad: Array<Record<string, unknown>> = [
      { UserId: 123 },
      { UserCode: { code: '000000' } },
      { DepartmentCode: ['K01'] },
      { IsRoot: 'true' },
      { IsRoot: 1 },
      { IsAdministrator: 'false' },
      { NeedChooseOrgFlag: 0 },
      { RoleIdList: 'role-1' },
      { RoleIdList: ['role-1', 42] },
      { RoleCodeList: [null] },
      { yfbmCodeList: [''] },
      { RoleIdList: ['  '] },
    ];
    for (const partial of bad) {
      expect(normalizeOperator(JSON.parse(redisOperator(partial))), JSON.stringify(partial)).toBeNull();
    }
  });

  it('array/object ở top-level -> null; field thiếu/null vẫn được phép', () => {
    expect(normalizeOperator([])).toBeNull();
    expect(normalizeOperator([{ UserCode: '000000' }])).toBeNull();
    const op = normalizeOperator({ UserCode: '000000' });
    expect(op?.userCode).toBe('000000');
    expect(op?.userId).toBeNull();
    expect(op?.roleIdList).toBeNull();
  });
});

describe('dot2475 A096/A097 đích next — IsLocalUrl fail-closed cả login trực tiếp', () => {
  it('path nội bộ giữ nguyên, kể cả query/hash', () => {
    expect(resolveAdoptTarget('/to-chuc?kw=1#x')).toBe('/to-chuc?kw=1#x');
    expect(resolveAdoptTarget('/du-lieu-co-ban/danh-muc-thuoc')).toBe(
      '/du-lieu-co-ban/danh-muc-thuoc',
    );
  });

  it('control/space/backslash/protocol-relative/tuyệt đối -> /', () => {
    for (const bad of [
      '//evil.example/',
      '/\\evil.example',
      '/\t/evil.example',
      '/\n/evil.example',
      '/\r\nLocation: https://evil.example',
      '/ /evil.example',
      '/to-chuc ',
      'https://evil.example/',
      'javascript:alert(1)',
      '\\\\evil.example',
    ]) {
      expect(resolveAdoptTarget(bad), JSON.stringify(bad)).toBe('/');
    }
  });

  it('LoginForm dùng helper dùng chung, không push next thô / SSO_URL thô', () => {
    const src = readFileSync('src/components/LoginForm.tsx', 'utf8');
    expect(src).toContain('resolveAdoptTarget(searchParams.get(\'next\'))');
    expect(src).not.toContain("router.push(searchParams.get('next')");
    expect(src).toContain('resolveSsoLoginUrl(');
    expect(src).not.toContain('${SSO_URL}/Login/Index');
  });
});

describe('dot2475 login trực tiếp — danh tính whitespace fail-closed', () => {
  function loginReq(body: unknown) {
    return { json: async () => body } as never;
  }

  it('username toàn khoảng trắng -> 400, không gọi CheckPwd', async () => {
    mocks.checkPwd.mockReset();
    const res = await loginPOST(loginReq({ username: '   ', password: 'x' }));
    expect(res.status).toBe(400);
    expect(mocks.checkPwd).not.toHaveBeenCalled();
  });

  it('CheckPwd trả id/account/topOrganizeId whitespace -> 401, không Set-Cookie', async () => {
    for (const user of [
      { id: ' ', account: '000000', topOrganizeId: 'org-1' },
      { id: 'user-1', account: '\t', topOrganizeId: 'org-1' },
      { id: 'user-1', account: '000000', topOrganizeId: '  ' },
    ]) {
      mocks.checkPwd.mockReset().mockResolvedValue(user);
      const res = await loginPOST(loginReq({ username: '000000', password: 'x' }));
      expect(res.status, JSON.stringify(user)).toBe(401);
      expect(res.headers.get('set-cookie')).toBeNull();
    }
  });

  it('CheckPwd hợp lệ -> 200 + Set-Cookie session như cũ', async () => {
    mocks.checkPwd
      .mockReset()
      .mockResolvedValue({ id: 'user-1', account: '000000', topOrganizeId: 'org-1' });
    const res = await loginPOST(loginReq({ username: '000000', password: 'x' }));
    expect(res.status).toBe(200);
    expect(res.headers.get('set-cookie')).toContain('ohis_next_session_base_hosp=');
  });
});

describe('dot2475 A096 resolveSsoLoginUrl — SSOHomeHost fail-closed', () => {
  it('thiếu/rỗng/sai scheme/userinfo -> mặc định 127.0.0.1:5208/Login/Index', () => {
    for (const bad of [undefined, null, '', '   ', 'javascript:alert(1)', '//evil.example', 'https://user:pass@evil.example', 'ftp://127.0.0.1:5208', 'khong-phai-url']) {
      expect(resolveSsoLoginUrl(bad), String(bad)).toBe('http://127.0.0.1:5208/Login/Index');
    }
  });
  it('http/https hợp lệ giữ origin + prefix, cắt slash thừa, bỏ query/hash', () => {
    expect(resolveSsoLoginUrl('http://127.0.0.1:5208')).toBe('http://127.0.0.1:5208/Login/Index');
    expect(resolveSsoLoginUrl('http://127.0.0.1:5208/')).toBe('http://127.0.0.1:5208/Login/Index');
    expect(resolveSsoLoginUrl('https://sso.example.vn:8443/sso/?x=1#y')).toBe('https://sso.example.vn:8443/sso/Login/Index');
  });
});
