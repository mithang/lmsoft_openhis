import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSession, SESSION_COOKIE } from '@/lib/session';

/**
 * Vòng 60 S1: chứng minh hành vi thật sau đỏ tồn dư
 * mrqc-r6-s1 (xem ghi chú vòng 60 trong file đó) — route
 * nguoi-dung/[account]/vai-tro dùng helper prepare dùng chung
 * cho GET+POST (1 điểm gọi requireApiOperator cho 2 handler)
 * vẫn guard + gia hạn cookie đúng hợp đồng vòng 5/6, và menu
 * (danh tính tổ chức phiên trên Shell) cùng hợp đồng:
 * - 401 vắng/giả phiên, thiếu mã người thao tác/tổ chức phiên
 *   (vòng 56): không Set-Cookie gia hạn, không gọi upstream.
 * - Response sau guard (200, 400 tham số lạ/body sai): gia hạn
 *   Max-Age=1800 khi qua throttle, Cache-Control no-store.
 * Workflow: Planning (đọc prepare/fail/menu route) → Review
 * (hợp đồng vòng 5/6/56, không nới lỏng bảo mật) →
 * Development (chỉ test; mã nguồn session/sso-adopt không có
 * defect ở đường này) → Testing (file này + regression họ
 * session) → Review → Publishing (parent).
 */
vi.mock('@/lib/baseapi', () => ({
  getMenuListbyAppId: vi.fn(),
  getOrgList: vi.fn(),
}));
vi.mock('@/lib/sso-admin', () => ({
  callSsoAdmin: vi.fn(),
  callSsoAdminUpdateUserRole: vi.fn(),
}));
vi.mock('@/lib/users', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/users')>();
  return { ...actual, fetchSysUserPage: vi.fn() };
});

import { GET as getMenu } from '@/app/api/menu/route';
import {
  GET as getVaiTro,
  POST as postVaiTro,
} from '@/app/api/nguoi-dung/[account]/vai-tro/route';
import { getMenuListbyAppId, getOrgList } from '@/lib/baseapi';
import { callSsoAdmin, callSsoAdminUpdateUserRole } from '@/lib/sso-admin';
import { fetchSysUserPage } from '@/lib/users';

const OPERATOR = {
  userId: 'u-r60s1',
  userCode: '000000',
  userName: 'Quản trị',
  topOrganizeId: 'org-r60',
  organizeId: 'org-r60',
};
const MINUTE = 60_000;
const PARAMS = { params: Promise.resolve({ account: 'nv01' }) };

/** Handler vai-tro khai kiểu trả về có undefined (prep.response);
 * hành vi thật luôn trả response — khẳng định tại biên test. */
async function getVaiTroRes(...args: Parameters<typeof getVaiTro>) {
  const res = await getVaiTro(...args);
  if (!res) throw new Error('GET vai-tro trả undefined');
  return res;
}
async function postVaiTroRes(...args: Parameters<typeof postVaiTro>) {
  const res = await postVaiTro(...args);
  if (!res) throw new Error('POST vai-tro trả undefined');
  return res;
}

describe('mrqc-r60-s1 vai-tro qua prepare dùng chung + menu: guard và gia hạn cookie', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.setSystemTime(Date.UTC(2027, 3, 10, 0, 0, 0));
    vi.mocked(fetchSysUserPage).mockResolvedValue({
      rows: [
        {
          account: 'nv01',
          id: 'user-nv01',
          organizeId: 'org-r60',
          topOrganizeId: 'org-r60',
        },
      ],
      total: 1,
      departmentFiltered: false,
    } as never);
    vi.mocked(callSsoAdmin).mockResolvedValue([
      { id: 'r1', text: 'Vai trò một', code: 'VT1', selected: true },
    ] as never);
    vi.mocked(getMenuListbyAppId).mockResolvedValue([] as never);
    vi.mocked(getOrgList).mockResolvedValue([
      { organizeId: 'org-con', topOrganizeId: 'org-r60', name: 'Cơ sở con' },
      { organizeId: 'org-r60', topOrganizeId: 'org-r60', name: 'Bệnh viện mẫu' },
    ] as never);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  function req(
    url: string,
    cookie?: string,
    init?: { method?: string; headers?: Record<string, string>; body?: string },
  ): NextRequest {
    return new NextRequest(`http://127.0.0.1:3020${url}`, {
      ...init,
      headers: {
        ...(cookie ? { cookie: `${SESSION_COOKIE}=${cookie}` } : {}),
        ...(init?.headers ?? {}),
      },
    });
  }

  /** Mint phiên rồi nhảy tới phút 29 (qua throttle 60 giây). */
  function agedSessionId(operator: typeof OPERATOR = OPERATOR): string {
    const s = createSession(operator);
    vi.setSystemTime(Date.now() + 29 * MINUTE);
    return s.id;
  }

  it('vai-tro GET: 401 vắng/giả phiên không gia hạn, không gọi upstream', async () => {
    const anon = await getVaiTroRes(req('/api/nguoi-dung/nv01/vai-tro'), PARAMS);
    expect(anon.status).toBe(401);
    expect(anon.headers.get('Set-Cookie')).toBeNull();
    const forged = await getVaiTroRes(
      req('/api/nguoi-dung/nv01/vai-tro', 'khong-ton-tai'),
      PARAMS,
    );
    expect(forged.status).toBe(401);
    expect(forged.headers.get('Set-Cookie')).toBeNull();
    expect(fetchSysUserPage).not.toHaveBeenCalled();
    expect(callSsoAdmin).not.toHaveBeenCalled();
  });

  it('vai-tro GET: 200 qua prepare gia hạn Max-Age=1800 + no-store; 400 tham số lạ sau guard vẫn gia hạn', async () => {
    const id = agedSessionId();
    const res = await getVaiTroRes(req('/api/nguoi-dung/nv01/vai-tro', id), PARAMS);
    expect(res.status).toBe(200);
    const setCookie = res.headers.get('Set-Cookie') ?? '';
    expect(setCookie).toContain(`${SESSION_COOKIE}=${id}`);
    expect(setCookie).toContain('Max-Age=1800');
    expect(setCookie).toContain('HttpOnly');
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    await expect(res.json()).resolves.toMatchObject({ ok: true, count: 1 });

    // Trong throttle 60 giây: không phát lại Set-Cookie nhưng
    // response sau guard vẫn no-store (vòng 29); qua throttle
    // thì 400 sau guard gia hạn như 200.
    const bad = await getVaiTroRes(
      req('/api/nguoi-dung/nv01/vai-tro?la=1', id),
      PARAMS,
    );
    expect(bad.status).toBe(400);
    expect(bad.headers.get('Set-Cookie')).toBeNull();
    expect(bad.headers.get('Cache-Control')).toBe('no-store');
    vi.setSystemTime(Date.now() + 61_000);
    const badLater = await getVaiTroRes(
      req('/api/nguoi-dung/nv01/vai-tro?la=1', id),
      PARAMS,
    );
    expect(badLater.status).toBe(400);
    expect(badLater.headers.get('Set-Cookie') ?? '').toContain('Max-Age=1800');
  });

  it('vai-tro POST: 400 body sai sau guard gia hạn, không ghi; 401 vắng phiên không gia hạn/không ghi', async () => {
    const id = agedSessionId();
    const res = await postVaiTroRes(
      req('/api/nguoi-dung/nv01/vai-tro', id, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ la: 1 }),
      }),
      PARAMS,
    );
    expect(res.status).toBe(400);
    expect(res.headers.get('Set-Cookie') ?? '').toContain('Max-Age=1800');
    expect(callSsoAdminUpdateUserRole).not.toHaveBeenCalled();

    const anon = await postVaiTroRes(
      req('/api/nguoi-dung/nv01/vai-tro', undefined, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ roleIds: [], confirm: true }),
      }),
      PARAMS,
    );
    expect(anon.status).toBe(401);
    expect(anon.headers.get('Set-Cookie')).toBeNull();
    expect(callSsoAdminUpdateUserRole).not.toHaveBeenCalled();
  });

  it('vai-tro: phiên thiếu mã người thao tác hoặc mã tổ chức -> 401 không gia hạn, không gọi upstream (vòng 56)', async () => {
    const noCode = agedSessionId({
      ...OPERATOR,
      userCode: '',
      userName: '',
    } as typeof OPERATOR);
    const resCode = await getVaiTroRes(req('/api/nguoi-dung/nv01/vai-tro', noCode), PARAMS);
    expect(resCode.status).toBe(401);
    expect(resCode.headers.get('Set-Cookie')).toBeNull();

    const noOrg = agedSessionId({
      ...OPERATOR,
      topOrganizeId: '',
      organizeId: '',
    } as typeof OPERATOR);
    const resOrg = await getVaiTroRes(req('/api/nguoi-dung/nv01/vai-tro', noOrg), PARAMS);
    expect(resOrg.status).toBe(401);
    expect(resOrg.headers.get('Set-Cookie')).toBeNull();
    expect(fetchSysUserPage).not.toHaveBeenCalled();
  });

  it('menu: 200 gia hạn + no-store, tên tổ chức khớp cơ sở phiên không lấy cơ sở con; 401 không gia hạn/không upstream', async () => {
    const id = agedSessionId();
    const res = await getMenu(req('/api/menu', id));
    expect(res.status).toBe(200);
    expect(res.headers.get('Set-Cookie') ?? '').toContain('Max-Age=1800');
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    await expect(res.json()).resolves.toMatchObject({
      ok: true,
      data: {
        organization: { organizeId: 'org-r60', organizeName: 'Bệnh viện mẫu' },
      },
    });

    vi.clearAllMocks();
    const anon = await getMenu(req('/api/menu'));
    expect(anon.status).toBe(401);
    expect(anon.headers.get('Set-Cookie')).toBeNull();
    expect(getMenuListbyAppId).not.toHaveBeenCalled();
    expect(getOrgList).not.toHaveBeenCalled();
  });
});
