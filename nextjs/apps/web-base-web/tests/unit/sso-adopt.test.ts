import { describe, expect, it, vi } from 'vitest';
import {
  REDIS_KEY_PREFIX,
  SSO_SESSION_TTL_SECONDS,
  adoptTargetFromRequest,
  normalizeOperator,
  resolveAdoptTarget,
  ssoRedisKey,
  validateSsoToken,
} from '@/lib/sso-adopt';
import { SSO_COOKIE } from '@/lib/cookies';

/** OperatorModel JSON PascalCase như Redis SSO lưu (Newtonsoft serialize). */
function redisOperator(partial: Record<string, unknown> = {}): string {
  return JSON.stringify({
    UserId: 'b245a633-1976-4dae-9153-58afed9d2b70',
    StaffId: null,
    UserCode: '000000',
    rygh: null,
    UserName: '000000',
    DepartmentCode: null,
    yfbmCodeList: null,
    RoleIdList: ['role-1'],
    RoleCodeList: null,
    IsHospAdministrator: false,
    IsAdministrator: true,
    IsRoot: false,
    LoginIPAddress: '127.0.0.1',
    LoginIPAddressName: null,
    LoginTime: '2026-12-13T04:36:00',
    OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
    TopOrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
    AppId: 'BASE.BASE',
    DepartmentName: null,
    token: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    access_token: null,
    NeedChooseOrgFlag: false,
    ...partial,
  });
}

describe('sso-adopt — hằng số hợp đồng UA', () => {
  it('cookie SSO đúng tên .NET (His.SSO + newtouch_loginuserkey_2016)', () => {
    expect(SSO_COOKIE).toBe('His.SSO_newtouch_loginuserkey_2016');
  });
  it('key Redis là OHIS:<token>, TTL trượt 30 phút', () => {
    expect(REDIS_KEY_PREFIX).toBe('OHIS');
    expect(ssoRedisKey('abc')).toBe('OHIS:abc');
    expect(SSO_SESSION_TTL_SECONDS).toBe(1800);
  });
});

describe('sso-adopt — normalizeOperator (PascalCase Redis -> camelCase)', () => {
  it('map đủ field danh tính + vai trò', () => {
    const op = normalizeOperator(JSON.parse(redisOperator()));
    expect(op).not.toBeNull();
    expect(op?.userId).toBe('b245a633-1976-4dae-9153-58afed9d2b70');
    expect(op?.userCode).toBe('000000');
    expect(op?.userName).toBe('000000');
    expect(op?.topOrganizeId).toBe('6d5752a7-234a-403e-aa1c-df8b45d3469f');
    expect(op?.roleIdList).toEqual(['role-1']);
    expect(op?.isAdministrator).toBe(true);
  });
  it('không phải object / JSON sai -> null', () => {
    expect(normalizeOperator(null)).toBeNull();
    expect(normalizeOperator('chuoi')).toBeNull();
    expect(normalizeOperator(42)).toBeNull();
  });
});

describe('sso-adopt — validateSsoToken (fake Redis)', () => {
  it('token rỗng -> null, không gọi Redis', async () => {
    const get = vi.fn();
    expect(await validateSsoToken('', { get, expire: vi.fn() })).toBeNull();
    expect(await validateSsoToken(null, { get, expire: vi.fn() })).toBeNull();
    expect(get).not.toHaveBeenCalled();
  });
  it('key không có -> null', async () => {
    const op = await validateSsoToken('3f2504e0-4f89-41d3-9a0c-0305e82c3301', {
      get: vi.fn().mockResolvedValue(null),
      expire: vi.fn(),
    });
    expect(op).toBeNull();
  });
  it('SIDELINED -> null (phiên bị đá)', async () => {
    const expire = vi.fn();
    const op = await validateSsoToken('3f2504e0-4f89-41d3-9a0c-0305e82c3301', {
      get: vi.fn().mockResolvedValue('SIDELINED'),
      expire,
    });
    expect(op).toBeNull();
    expect(expire).not.toHaveBeenCalled();
  });
  it('JSON hỏng -> null', async () => {
    const op = await validateSsoToken('3f2504e0-4f89-41d3-9a0c-0305e82c3301', {
      get: vi.fn().mockResolvedValue('{khong-phai-json'),
      expire: vi.fn(),
    });
    expect(op).toBeNull();
  });
  it('thiếu cả UserId + UserCode -> null (đúng GetCurrent)', async () => {
    const op = await validateSsoToken('3f2504e0-4f89-41d3-9a0c-0305e82c3301', {
      get: vi.fn().mockResolvedValue(redisOperator({ UserId: null, UserCode: null })),
      expire: vi.fn(),
    });
    expect(op).toBeNull();
  });
  it('phiên sống -> operator + refresh TTL 1800 đúng key OHIS:', async () => {
    const expire = vi.fn().mockResolvedValue(1);
    const op = await validateSsoToken('3f2504e0-4f89-41d3-9a0c-0305e82c3301', {
      get: vi.fn().mockResolvedValue(redisOperator()),
      expire,
    });
    expect(op?.userCode).toBe('000000');
    expect(expire).toHaveBeenCalledWith('OHIS:3f2504e0-4f89-41d3-9a0c-0305e82c3301', 1800);
  });
  it('Redis lỗi -> null (route về form login, không crash)', async () => {
    const op = await validateSsoToken('3f2504e0-4f89-41d3-9a0c-0305e82c3301', {
      get: vi.fn().mockRejectedValue(new Error('ECONNREFUSED')),
      expire: vi.fn(),
    });
    expect(op).toBeNull();
  });
});

describe('sso-adopt — resolveAdoptTarget (chống open-redirect)', () => {
  it('path tương đối được giữ', () => {
    expect(resolveAdoptTarget('/')).toBe('/');
    expect(resolveAdoptTarget('/co-so')).toBe('/co-so');
    expect(resolveAdoptTarget('/co-so?kw=1')).toBe('/co-so?kw=1');
  });
  it('URL tuyệt đối / protocol-relative / backslash / rỗng -> /', () => {
    expect(resolveAdoptTarget('https://evil.example/')).toBe('/');
    expect(resolveAdoptTarget('//evil.example/')).toBe('/');
    expect(resolveAdoptTarget('/\\evil')).toBe('/');
    expect(resolveAdoptTarget('')).toBe('/');
    expect(resolveAdoptTarget(null)).toBe('/');
  });
});

describe('sso-adopt — adoptTargetFromRequest (deep link qua middleware rewrite)', () => {
  const fakeReq = (nextParam: string | null, rawUrl: string, header: string | null) => ({
    nextUrl: {
      searchParams: new URLSearchParams(
        nextParam ? `next=${encodeURIComponent(nextParam)}` : '',
      ),
    },
    url: rawUrl,
    headers: { get: () => header },
  });
  it('query next thắng', () => {
    expect(
      adoptTargetFromRequest(
        fakeReq('/co-so', 'http://127.0.0.1:3638/api/auth/sso-adopt', null),
      ),
    ).toBe('/co-so');
  });
  it('query trống -> lấy next trong URL thô', () => {
    expect(
      adoptTargetFromRequest(
        fakeReq(null, 'http://127.0.0.1:3638/api/auth/sso-adopt?next=%2Fco-so', null),
      ),
    ).toBe('/co-so');
  });
  it('cả hai trống -> lấy header x-adopt-next', () => {
    expect(
      adoptTargetFromRequest(
        fakeReq(null, 'http://127.0.0.1:3638/api/auth/sso-adopt', '/co-so'),
      ),
    ).toBe('/co-so');
  });
  it('không nguồn nào -> /; header độc hại -> /', () => {
    expect(
      adoptTargetFromRequest(
        fakeReq(null, 'http://127.0.0.1:3638/api/auth/sso-adopt', null),
      ),
    ).toBe('/');
    expect(
      adoptTargetFromRequest(
        fakeReq(null, 'http://127.0.0.1:3638/api/auth/sso-adopt', 'https://evil.example/'),
      ),
    ).toBe('/');
  });
});
