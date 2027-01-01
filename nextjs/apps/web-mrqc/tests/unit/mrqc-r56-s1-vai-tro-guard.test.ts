import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

/**
 * Vòng 56 S1 — residual vòng 55: handler thứ hai (POST ghi) của
 * route vai-tro chưa có guard tường minh ở tầng route cho
 * operator/tổ chức phiên và tổ chức của người dùng đích. Trước
 * đây các chốt này chỉ nằm rải ở lib phía sau (fetchSysUserPage
 * ném NO_ORGANIZE, callSsoAdminUpdateUserRole ném thiếu mã
 * người thao tác thành 502) và hồ sơ đích trả về từ upstream
 * không được đối chiếu tổ chức phiên trước khi đọc/ghi vai trò
 * — backend UpdateUserRole không kiểm tra người dùng đích
 * thuộc tổ chức nào, chỉ lọc vai trò theo tổ chức. Nay route
 * chặn fail-closed TRƯỚC mọi gọi upstream/ghi: phiên thiếu mã
 * người thao tác hoặc mã tổ chức -> 401; đích không chứng minh
 * được thuộc tổ chức phiên (organizeId/topOrganizeId đều lệch
 * hoặc thiếu) -> 409. Mock toàn bộ upstream, không ghi DB thật.
 */
// importOriginal: giữ helper thật (isBlankIdentityText mà
// user-token dùng để chuẩn hóa mã người thao tác/tổ chức),
// chỉ thay getSession/withSessionRefresh.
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
];

function req(method: string, body?: unknown) {
  return new NextRequest('http://127.0.0.1:3020/api/nguoi-dung/zzfake01/vai-tro', {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
const params = { params: Promise.resolve({ account: 'zzfake01' }) };
const postBody = { roleIds: ['role-doc'], confirm: true };

function mockTargetRow(row: Record<string, unknown>) {
  mockedPage.mockResolvedValue({
    rows: [{ account: 'zzfake01', id: 'user-zzfake', name: 'ZZFAKE', ...row }],
    total: 1, departmentFiltered: false,
  } as never);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedSession.mockReturnValue(OPERATOR);
  mockTargetRow({ organizeId: 'org-1', topOrganizeId: 'org-1' });
  mockedRead.mockResolvedValue(TREE as never);
  mockedWrite.mockResolvedValue('Thao tác thành công' as never);
});

describe('mrqc r56 s1 — guard operator/tổ chức phiên ở route vai-tro', () => {
  it('POST phiên thiếu mã người thao tác (chỉ userId) -> 401, không gọi upstream, không ghi', async () => {
    mockedSession.mockReturnValue({
      userId: 'op-1', userCode: '  ', userName: null, topOrganizeId: 'org-1',
    } as never);
    const res = await POST(req('POST', postBody), params);
    expect(res.status).toBe(401);
    expect((await res.json()).error).toContain('thiếu mã người thao tác');
    expect(mockedPage).not.toHaveBeenCalled();
    expect(mockedRead).not.toHaveBeenCalled();
    expect(mockedWrite).not.toHaveBeenCalled();
  });

  it('POST phiên thiếu mã tổ chức (trắng/vô hình cả hai cấp) -> 401, không ghi', async () => {
    mockedSession.mockReturnValue({
      userId: 'op-1', userCode: '000000', userName: '000000',
      topOrganizeId: '   ', organizeId: '\u200b',
    } as never);
    const res = await POST(req('POST', postBody), params);
    expect(res.status).toBe(401);
    expect((await res.json()).error).toContain('thiếu mã tổ chức');
    expect(mockedPage).not.toHaveBeenCalled();
    expect(mockedWrite).not.toHaveBeenCalled();
  });

  it('GET phiên thiếu mã tổ chức -> 401 nhất quán handler ghi, không gọi upstream', async () => {
    mockedSession.mockReturnValue({
      userId: 'op-1', userCode: '000000', userName: '000000',
      topOrganizeId: null, organizeId: null,
    } as never);
    const res = await GET(req('GET'), params);
    expect(res.status).toBe(401);
    expect(mockedPage).not.toHaveBeenCalled();
    expect(mockedRead).not.toHaveBeenCalled();
  });

  it('chưa đăng nhập -> 401, không gọi upstream (guard phiên sẵn có)', async () => {
    mockedSession.mockReturnValue(null as never);
    const res = await POST(req('POST', postBody), params);
    expect(res.status).toBe(401);
    expect(mockedPage).not.toHaveBeenCalled();
    expect(mockedWrite).not.toHaveBeenCalled();
  });

  it('mã người thao tác lùi userName + tổ chức lùi organizeId vẫn ghi hợp lệ', async () => {
    mockedSession.mockReturnValue({
      userId: 'op-1', userCode: ' ', userName: '000000',
      topOrganizeId: null, organizeId: 'org-1',
    } as never);
    mockedRead
      .mockResolvedValueOnce(TREE as never)
      .mockResolvedValueOnce(
        TREE.map((r) => ({ ...r, selected: r.id === 'role-doc', checkstate: r.id === 'role-doc' ? 1 : 0 })) as never,
      );
    const res = await POST(req('POST', postBody), params);
    expect(res.status).toBe(200);
    expect(mockedWrite).toHaveBeenCalledTimes(1);
  });
});

describe('mrqc r56 s1 — guard tổ chức người dùng đích trước ghi', () => {
  it('POST đích thuộc tổ chức khác (cả hai mã lệch) -> 409, không đọc vai trò, không ghi', async () => {
    mockTargetRow({ organizeId: 'org-khac', topOrganizeId: 'org-khac' });
    const res = await POST(req('POST', postBody), params);
    expect(res.status).toBe(409);
    expect((await res.json()).error).toContain('tổ chức hiện tại');
    expect(mockedRead).not.toHaveBeenCalled();
    expect(mockedWrite).not.toHaveBeenCalled();
  });

  it('POST hồ sơ đích thiếu cả hai mã tổ chức -> 409 fail-closed, không ghi', async () => {
    mockTargetRow({});
    const res = await POST(req('POST', postBody), params);
    expect(res.status).toBe(409);
    expect(mockedRead).not.toHaveBeenCalled();
    expect(mockedWrite).not.toHaveBeenCalled();
  });

  it('GET đích thuộc tổ chức khác -> 409, không đọc vai trò', async () => {
    mockTargetRow({ organizeId: 'org-khac', topOrganizeId: 'org-khac' });
    const res = await GET(req('GET'), params);
    expect(res.status).toBe(409);
    expect(mockedRead).not.toHaveBeenCalled();
  });

  it('đích khớp tổ chức phiên qua topOrganizeId (organizeId nhân viên khác) vẫn qua', async () => {
    mockTargetRow({ organizeId: 'org-con', topOrganizeId: 'org-1' });
    const res = await GET(req('GET'), params);
    expect(res.status).toBe(200);
    expect(mockedRead).toHaveBeenCalledTimes(1);
  });

  it('vai trò lạ ngoài tổ chức -> 400, không ghi (guard sẵn có giữ nguyên)', async () => {
    const res = await POST(req('POST', { roleIds: ['role-la'], confirm: true }), params);
    expect(res.status).toBe(400);
    expect(mockedWrite).not.toHaveBeenCalled();
  });
});
