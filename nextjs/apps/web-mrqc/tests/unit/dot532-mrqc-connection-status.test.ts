import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from '@/app/api/connection-status/route';

/**
 * Unit dot-532 — GET /api/connection-status không trả detail lỗi upstream thô
 * (carry dot-513/dot-529, mock lib, không gọi mạng): probe rejected (Error /
 * string / object chứa IP, cổng, token, message nội bộ) chỉ trả detail tiếng
 * Việt generic; success shape/count/unlock giữ nguyên; unauth vẫn 401 và
 * không gọi upstream. Guard session/auth không đổi.
 */
// Vòng 59 S1: route đi qua requireApiOperator nên mock session
// phải có withSessionRefresh passthrough — thiếu nó fixture đỏ
// sẵn trên nền (31 FAIL/6 file) thay vì kiểm nghiệp vụ. Giữ nguyên
// assertion cũ, khóa thêm số lần bọc gia hạn: 401 không bọc,
// mỗi response sau guard bọc đúng 1 lần.
// Vòng 64 S1: route vòng 63 gọi normalizedUserOrganizeId
// (user-token) import isBlankIdentityText từ session — mock
// trần thiếu export đó làm 3 test success/fail đỏ sẵn. Mock
// một phần qua importOriginal: giữ helper thật, chỉ thay
// getSession/withSessionRefresh như cũ.
vi.mock('@/lib/session', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/session')>();
  return {
    ...actual,
    SESSION_COOKIE: 'ohis_next_session_mrqc',
    getSession: vi.fn(),
    withSessionRefresh: vi.fn((_req: unknown, res: unknown) => res),
  };
});
vi.mock('@/lib/baseapi', () => ({
  getOrgList: vi.fn(),
  getDepartList: vi.fn(),
  getSysUserPage: vi.fn(),
  getMenuList: vi.fn(),
  getRegAppList: vi.fn(),
}));

import { getSession, withSessionRefresh } from '@/lib/session';
import { getDepartList, getMenuList, getOrgList, getRegAppList, getSysUserPage } from '@/lib/baseapi';

const mockedGetSession = vi.mocked(getSession);
const mockedOrg = vi.mocked(getOrgList);
const mockedDepart = vi.mocked(getDepartList);
const mockedUsers = vi.mocked(getSysUserPage);
const mockedMenu = vi.mocked(getMenuList);
const mockedRegApps = vi.mocked(getRegAppList);

const OPERATOR = { userId: 'x', userCode: '000000', userName: '000000', topOrganizeId: 'org-1' } as never;
const GENERIC_DETAIL = 'Chưa kết nối được, vui lòng thử lại sau';
const UNLOCK = 'Đã kết nối bằng quyền truy cập của hệ thống; nếu vẫn lỗi, kiểm tra hệ thống xác thực.'; // dot-1457 wording, dot-1993 cập nhật ghim; dot-2003 catalog prune nhưng contract unlock giữ nguyên (inline ở route)

interface StatusRow {
  id: string;
  name: string;
  endpoint: string;
  reachable: boolean;
  blocked: boolean;
  detail: string;
  unlock: string;
}

function req() {
  return new NextRequest('http://127.0.0.1:3522/api/connection-status');
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetSession.mockReturnValue(OPERATOR);
  mockedOrg.mockResolvedValue([{}, {}] as never);
  mockedDepart.mockResolvedValue([{}] as never);
  mockedUsers.mockResolvedValue({ total: 1, rows: [{}] } as never);
  mockedMenu.mockResolvedValue([] as never);
  mockedRegApps.mockResolvedValue([{}, {}, {}] as never);
});

describe('GET /api/connection-status (dot-532)', () => {
  it('chưa login → 401 shape cũ, không gọi upstream', async () => {
    mockedGetSession.mockReturnValue(null);
    const res = await GET(req());
    expect(withSessionRefresh).toHaveBeenCalledTimes(0);
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ ok: false, error: 'Phiên đăng nhập không hợp lệ' });
    expect(mockedOrg).not.toHaveBeenCalled();
    expect(mockedDepart).not.toHaveBeenCalled();
    expect(mockedUsers).not.toHaveBeenCalled();
    expect(mockedMenu).not.toHaveBeenCalled();
    expect(mockedRegApps).not.toHaveBeenCalled();
  });

  it('success → 200, shape/count/unlock giữ nguyên, probe đúng tham số', async () => {
    const res = await GET(req());
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(200);
    const json = (await res.json()) as { ok: boolean; data: StatusRow[] };
    expect(json.ok).toBe(true);
    expect(json.data).toEqual([
      { id: 'orgs', name: 'Tổ chức', endpoint: 'Dữ liệu thật qua API', reachable: true, blocked: false, detail: '2 mục', unlock: UNLOCK },
      { id: 'departments', name: 'Khoa / Phòng', endpoint: 'Dữ liệu thật qua API', reachable: true, blocked: false, detail: '1 mục', unlock: UNLOCK },
      // getSysUserPage trả object (không phải mảng) → detail 'Kết nối được' như cũ.
      { id: 'users', name: 'Người dùng', endpoint: 'Dữ liệu thật qua API', reachable: true, blocked: false, detail: 'Kết nối được', unlock: UNLOCK },
      { id: 'menu', name: 'Menu theo vai trò', endpoint: 'Dữ liệu thật qua API', reachable: true, blocked: false, detail: '0 mục', unlock: UNLOCK },
      { id: 'reg-apps', name: 'Ứng dụng đã đăng ký', endpoint: 'Dữ liệu thật qua API', reachable: true, blocked: false, detail: '3 mục', unlock: '' },
    ]);
    expect(mockedOrg).toHaveBeenCalledWith(OPERATOR);
    expect(mockedDepart).toHaveBeenCalledWith(OPERATOR);
    expect(mockedUsers).toHaveBeenCalledWith(1, 1, undefined, OPERATOR);
    expect(mockedMenu).toHaveBeenCalledWith(OPERATOR);
    expect(mockedRegApps).toHaveBeenCalledWith(OPERATOR);
  });

  it('upstream fail (Error/string/object thô) → detail generic, không lộ chuỗi thô', async () => {
    mockedOrg.mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:8016 token=raw-secret-token'));
    mockedDepart.mockRejectedValue('SqlException: Server=10.0.0.9;Database=NewtouchHIS_Base;Password=raw-pass');
    mockedUsers.mockRejectedValue({ message: 'Xác thực token thất bại tại http://internal-host:7001/api/sysuser' });
    mockedMenu.mockRejectedValue(new Error(''));
    mockedRegApps.mockRejectedValue(undefined);

    const res = await GET(req());
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(200);
    const text = await res.text();
    for (const raw of ['ECONNREFUSED', '127.0.0.1', '8016', 'raw-secret-token', 'SqlException', '10.0.0.9', 'raw-pass', 'internal-host', '7001']) {
      expect(text).not.toContain(raw);
    }
    const json = JSON.parse(text) as { ok: boolean; data: StatusRow[] };
    expect(json.ok).toBe(true);
    expect(json.data.map((r) => r.id)).toEqual(['orgs', 'departments', 'users', 'menu', 'reg-apps']);
    for (const row of json.data) {
      expect(row.reachable).toBe(false);
      expect(row.blocked).toBe(true);
      expect(row.detail).toBe(GENERIC_DETAIL);
      expect(row.endpoint).toBe('Dữ liệu thật qua API');
    }
    expect(json.data[0]?.unlock).toBe(UNLOCK);
    expect(json.data[4]?.unlock).toBe('');
  });

  it('mixed success/fail → từng dòng giữ đúng trạng thái, dòng fail generic', async () => {
    mockedDepart.mockRejectedValue(new Error('Upstream 8016 timeout: Bearer raw-jwt'));
    const res = await GET(req());
    expect(withSessionRefresh).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(200);
    const json = (await res.json()) as { ok: boolean; data: StatusRow[] };
    expect(json.data[0]).toMatchObject({ id: 'orgs', reachable: true, blocked: false, detail: '2 mục' });
    expect(json.data[1]).toMatchObject({ id: 'departments', reachable: false, blocked: true, detail: GENERIC_DETAIL, unlock: UNLOCK });
    expect(JSON.stringify(json)).not.toContain('raw-jwt');
    expect(JSON.stringify(json)).not.toContain('8016');
  });
});
