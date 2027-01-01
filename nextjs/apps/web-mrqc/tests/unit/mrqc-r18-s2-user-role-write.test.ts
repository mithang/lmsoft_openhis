import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

/**
 * Vòng 18 S2 — mục 35 SysUser/UpdateUserRole (MISSING) + phần ghi
 * mục 31 Roles (PARTIAL). Mock toàn bộ upstream, KHÔNG ghi DB thật.
 * Hợp đồng: GET /api/nguoi-dung/[account]/vai-tro trả mọi vai trò của
 * tổ chức phiên + cờ held; POST {roleIds, confirm:true} ghi qua
 * SsoAdmin UpdateUserRole (backend đã có), fail-closed: thiếu confirm,
 * roleId lạ/trùng, payload upstream lệch spec, ghi xong đọc lại lệch
 * tập đều lỗi tường minh, không success giả.
 */
// Vòng 57 S1 (residual vòng 56): importOriginal giữ helper thật
// (isBlankIdentityText mà user-token/route vai-tro dùng cho guard
// operator/tổ chức), chỉ thay getSession/withSessionRefresh.
vi.mock('@/lib/session', async (importOriginal) => {
  const orig = await importOriginal<typeof import('@/lib/session')>();
  return {
    ...orig,
    getSession: vi.fn(),
    withSessionRefresh: (_req: unknown, res: unknown) => res,
  };
});
vi.mock('@/lib/users', async (importOriginal) => {
  const orig = await importOriginal<typeof import('@/lib/users')>();
  return { ...orig, fetchSysUserPage: vi.fn() };
});
vi.mock('@/lib/sso-admin', async (importOriginal) => {
  const orig = await importOriginal<typeof import('@/lib/sso-admin')>();
  return { ...orig, callSsoAdmin: vi.fn(), callSsoAdminUpdateUserRole: vi.fn() };
});

import { GET, POST } from '@/app/api/nguoi-dung/[account]/vai-tro/route';
import { getSession } from '@/lib/session';
import { fetchSysUserPage } from '@/lib/users';
import { callSsoAdmin, callSsoAdminUpdateUserRole } from '@/lib/sso-admin';
import { parseRoleOptions, roleOptionsOf, validateRoleAssignment } from '@/lib/user-roles';

const mockedSession = vi.mocked(getSession);
const mockedPage = vi.mocked(fetchSysUserPage);
const mockedRead = vi.mocked(callSsoAdmin);
const mockedWrite = vi.mocked(callSsoAdminUpdateUserRole);

const OPERATOR = {
  userId: 'op-1', userCode: '000000', userName: '000000',
  topOrganizeId: 'org-1',
} as never;

const TREE = [
  { id: 'role-qc', text: 'Kiểm soát chất lượng', code: 'QC', selected: true, checkstate: 1 },
  { id: 'role-doc', text: 'Bác sĩ', code: 'BS', selected: false, checkstate: 0 },
  { id: 'role-nurse', text: 'Điều dưỡng', code: null, selected: false, checkstate: 0 },
];

function req(method: string, body?: unknown, headers: Record<string, string> = {}) {
  return new NextRequest('http://127.0.0.1:3020/api/nguoi-dung/zzfake01/vai-tro', {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
const params = { params: Promise.resolve({ account: 'zzfake01' }) };

beforeEach(() => {
  vi.clearAllMocks();
  mockedSession.mockReturnValue(OPERATOR);
  mockedPage.mockResolvedValue({
    rows: [{ account: 'zzfake01', id: 'user-zzfake', name: 'ZZFAKE', organizeId: 'org-1', topOrganizeId: 'org-1' }],
    total: 1, departmentFiltered: false,
  } as never);
  mockedRead.mockResolvedValue(TREE as never);
  mockedWrite.mockResolvedValue('Thao tác thành công (hiệu lực khi người dùng đăng nhập lại)' as never);
});

describe('parseRoleOptions / roleOptionsOf / validateRoleAssignment', () => {
  it('parse mọi vai trò kèm held; payload lệch spec -> null', () => {
    expect(parseRoleOptions(TREE)).toEqual([
      { id: 'role-qc', name: 'Kiểm soát chất lượng', code: 'QC', held: true },
      { id: 'role-doc', name: 'Bác sĩ', code: 'BS', held: false },
      { id: 'role-nurse', name: 'Điều dưỡng', code: null, held: false },
    ]);
    expect(parseRoleOptions([{ id: '', text: 'X', checkstate: 0 }])).toBeNull();
    expect(parseRoleOptions([...TREE, TREE[0]])).toBeNull();
    expect(parseRoleOptions([{ id: 'r', text: 'X', password: 'p' }])).toBeNull();
    expect(parseRoleOptions('nope')).toBeNull();
    expect(parseRoleOptions([])).toEqual([]);
  });
  it('roleOptionsOf phía client chặt shape + count', () => {
    const opts = parseRoleOptions(TREE)!;
    expect(roleOptionsOf(opts, 3)).toEqual(opts);
    expect(roleOptionsOf(opts, 2)).toBeNull();
    expect(roleOptionsOf([{ id: 'r', name: 'X', code: null, held: 'yes' }], 1)).toBeNull();
  });
  it('validateRoleAssignment: lạ/trùng/rỗng-id bị chặn, tập hợp lệ qua', () => {
    const opts = parseRoleOptions(TREE)!;
    expect(validateRoleAssignment(['role-doc'], opts)).toEqual({ ok: true, roleIds: ['role-doc'] });
    expect(validateRoleAssignment([], opts)).toEqual({ ok: true, roleIds: [] });
    expect(validateRoleAssignment(['role-la'], opts).ok).toBe(false);
    expect(validateRoleAssignment(['role-doc', 'role-doc'], opts).ok).toBe(false);
    expect(validateRoleAssignment([' role-doc '], opts).ok).toBe(false);
  });
});

describe('GET vai-tro', () => {
  it('401 chưa login; 404 tài khoản không tồn tại', async () => {
    mockedSession.mockReturnValue(null as never);
    expect((await GET(req('GET'), params)).status).toBe(401);
    mockedSession.mockReturnValue(OPERATOR);
    mockedPage.mockResolvedValue({ rows: [], total: 0, departmentFiltered: false } as never);
    expect((await GET(req('GET'), params)).status).toBe(404);
  });
  it('200 trả options + held, targetUserId từ hồ sơ thật', async () => {
    const res = await GET(req('GET'), params);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.count).toBe(3);
    expect(body.data[0]).toMatchObject({ id: 'role-qc', held: true });
    expect(mockedRead).toHaveBeenCalledWith(OPERATOR, 'GetRoleList', expect.objectContaining({ targetUserId: 'user-zzfake' }));
  });
  it('upstream lệch spec -> 502', async () => {
    mockedRead.mockResolvedValue([{ id: 'r' }] as never);
    expect((await GET(req('GET'), params)).status).toBe(502);
  });
});

describe('POST vai-tro (ghi UpdateUserRole)', () => {
  it('thiếu confirm:true -> 400, không ghi', async () => {
    const res = await POST(req('POST', { roleIds: ['role-doc'] }), params);
    expect(res.status).toBe(400);
    expect(mockedWrite).not.toHaveBeenCalled();
  });
  it('khóa lạ (organizeId) -> 400 strict, không ghi', async () => {
    const res = await POST(req('POST', { roleIds: [], confirm: true, organizeId: 'org-khac' }), params);
    expect(res.status).toBe(400);
    expect(mockedWrite).not.toHaveBeenCalled();
  });
  it('roleId lạ ngoài tổ chức -> 400, không ghi (backend gốc lọc thầm)', async () => {
    const res = await POST(req('POST', { roleIds: ['role-la'], confirm: true }), params);
    expect(res.status).toBe(400);
    expect(mockedWrite).not.toHaveBeenCalled();
  });
  it('ghi hợp lệ: gọi UpdateUserRole đúng target + đọc lại khớp tập', async () => {
    mockedRead
      .mockResolvedValueOnce(TREE as never)
      .mockResolvedValueOnce(TREE.map((r) => ({ ...r, selected: r.id === 'role-doc', checkstate: r.id === 'role-doc' ? 1 : 0 })) as never);
    const res = await POST(req('POST', { roleIds: ['role-doc'], confirm: true }), params);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toEqual([{ id: 'role-doc', name: 'Bác sĩ', code: 'BS' }]);
    expect(mockedWrite).toHaveBeenCalledWith(OPERATOR, { targetUserId: 'user-zzfake', roleIds: ['role-doc'] });
  });
  it('gỡ hết vai trò (roleIds rỗng) hợp lệ như gốc', async () => {
    mockedRead
      .mockResolvedValueOnce(TREE as never)
      .mockResolvedValueOnce(TREE.map((r) => ({ ...r, selected: false, checkstate: 0 })) as never);
    const res = await POST(req('POST', { roleIds: [], confirm: true }), params);
    expect(res.status).toBe(200);
    expect((await res.json()).data).toEqual([]);
  });
  it('đọc lại sau ghi lệch tập -> 502 tường minh, không success giả', async () => {
    mockedRead.mockResolvedValue(TREE as never); // held vẫn role-qc
    const res = await POST(req('POST', { roleIds: ['role-doc'], confirm: true }), params);
    expect(res.status).toBe(502);
  });
  it('upstream ghi lỗi -> 502', async () => {
    mockedWrite.mockRejectedValue(new Error('Thao tác thất bại'));
    const res = await POST(req('POST', { roleIds: ['role-doc'], confirm: true }), params);
    expect(res.status).toBe(502);
  });
});
