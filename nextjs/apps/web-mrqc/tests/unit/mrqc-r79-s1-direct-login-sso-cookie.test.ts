import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

/**
 * Vòng 79 S1 (residual họ vòng 32/39/44/78): đăng nhập trực
 * tiếp thành công chỉ hủy phiên BFF cũ trình kèm (vòng 44)
 * mà không đụng cookie SSO còn trong trình duyệt. Trên máy
 * trạm dùng chung, người trước chưa đăng xuất SSO (cookie SSO
 * còn sống), người kế tiếp mở /login đăng nhập trực tiếp bằng
 * tài khoản của mình: phiên BFF mới đúng người kế tiếp, nhưng
 * cookie SSO vẫn là người trước. Khi phiên BFF chết (hết
 * trượt 30 phút/trần 12 giờ/khởi động lại tiến trình),
 * requireOperator/middleware thấy cookie SSO còn sống và
 * sso-adopt mint lại phiên người trước không cần mật khẩu —
 * đúng lỗ hồi sinh người cũ mà đăng xuất vòng 39/41 và adopt
 * đối chiếu danh tính vòng 32 đã đóng ở các cửa khác, còn sót
 * ở cửa đăng nhập trực tiếp đổi người.
 * Nay đăng nhập trực tiếp thành công đối chiếu cookie SSO
 * trình kèm bằng chính validateSsoToken/sameSsoIdentity vòng
 * 32: cùng người thì giữ nguyên cookie SSO (không phá SSO
 * cổng khác trong cùng trình duyệt); khác người đã chứng minh
 * bằng token còn sống thì thu hồi token (revokeSsoToken vòng
 * 41/45/49: DEL Redis + quét phiên cùng người trong cổng) và
 * xóa cookie SSO; token chết/rác/không chứng minh được thì
 * chỉ xóa cookie (không thu hồi mù, không giữ cookie để
 * adopt thử lại người cũ). Đăng nhập thất bại không chạm
 * cookie/token SSO của người trước — đoán sai mật khẩu không
 * đá được phiên SSO đang sống. Không có cookie SSO thì
 * không chạm Redis như cũ. Mock CheckPwd + validate/revoke
 * SSO, sameSsoIdentity thật, không gọi upstream/Redis thật.
 */
vi.mock('@/lib/baseapi', () => ({
  checkPwd: vi.fn(),
}));
vi.mock('@/lib/sso-adopt', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/sso-adopt')>();
  return {
    ...actual,
    validateSsoToken: vi.fn(),
    revokeSsoToken: vi.fn(),
  };
});

import { checkPwd } from '@/lib/baseapi';
import { revokeSsoToken, validateSsoToken } from '@/lib/sso-adopt';
import { POST as loginPOST } from '@/app/api/auth/login/route';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { getSession } from '@/lib/session';

// Token giả ghép mảnh tại chỗ, không phải secret thật.
const SSO_TOKEN = ['11111111', '2222', '4333', '8444', '555555555555'].join('-');

function loginReq(ssoToken: string | null) {
  return new NextRequest('http://127.0.0.1:3020/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(ssoToken ? { cookie: `${SSO_COOKIE}=${ssoToken}` } : {}),
    },
    body: JSON.stringify({ username: 'acc-r79-b', password: 'mat-khau' }),
  });
}

function sessionIdFromSetCookie(res: Response): string {
  const header = res.headers.get('set-cookie') ?? '';
  const match = header.match(new RegExp(`${SESSION_COOKIE}=([^;,]+)`));
  return match?.[1] ?? '';
}

describe('mrqc r79 s1 — đăng nhập trực tiếp xử lý cookie SSO người trước', () => {
  beforeEach(() => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NODE_ENV', 'test');
    vi.clearAllMocks();
    vi.mocked(checkPwd).mockResolvedValue({
      id: 'user-r79-b',
      account: 'acc-r79-b',
      topOrganizeId: 'org-r79',
    } as never);
    vi.mocked(revokeSsoToken).mockResolvedValue(true);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('cookie SSO người khác còn sống: thu hồi token + xóa cookie SSO, phiên mới đúng người đăng nhập', async () => {
    vi.mocked(validateSsoToken).mockResolvedValue({
      userId: 'user-r79-a',
      userCode: 'acc-r79-a',
    } as never);

    const res = await loginPOST(loginReq(SSO_TOKEN));

    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(validateSsoToken).toHaveBeenCalledWith(SSO_TOKEN);
    expect(revokeSsoToken).toHaveBeenCalledWith(SSO_TOKEN);
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain(`${SSO_COOKIE}=;`);
    expect(setCookie).toContain('Max-Age=0');
    expect(getSession(sessionIdFromSetCookie(res))?.userId).toBe('user-r79-b');
  });

  it('cookie SSO cùng người (khác hoa GUID): giữ nguyên, không thu hồi, không xóa', async () => {
    vi.mocked(validateSsoToken).mockResolvedValue({
      userId: 'USER-R79-B',
      userCode: 'acc-r79-b',
    } as never);

    const res = await loginPOST(loginReq(SSO_TOKEN));

    expect(res.status).toBe(200);
    expect(revokeSsoToken).not.toHaveBeenCalled();
    expect(res.headers.get('set-cookie') ?? '').not.toContain(SSO_COOKIE);
    expect(getSession(sessionIdFromSetCookie(res))?.userId).toBe('user-r79-b');
  });

  it('token SSO chết/rác không chứng minh được danh tính: chỉ xóa cookie, không thu hồi mù', async () => {
    vi.mocked(validateSsoToken).mockResolvedValue(null);

    const res = await loginPOST(loginReq(SSO_TOKEN));

    expect(res.status).toBe(200);
    expect(revokeSsoToken).not.toHaveBeenCalled();
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain(`${SSO_COOKIE}=;`);
    expect(setCookie).toContain('Max-Age=0');
  });

  it('không cookie SSO: không chạm validate/revoke, không xóa cookie thừa', async () => {
    const res = await loginPOST(loginReq(null));

    expect(res.status).toBe(200);
    expect(validateSsoToken).not.toHaveBeenCalled();
    expect(revokeSsoToken).not.toHaveBeenCalled();
    expect(res.headers.get('set-cookie') ?? '').not.toContain(SSO_COOKIE);
  });

  it('đăng nhập thất bại: không chạm cookie/token SSO người trước', async () => {
    vi.mocked(checkPwd).mockResolvedValue(null as never);

    const res = await loginPOST(loginReq(SSO_TOKEN));

    expect(res.status).toBe(401);
    expect(validateSsoToken).not.toHaveBeenCalled();
    expect(revokeSsoToken).not.toHaveBeenCalled();
    expect(res.headers.get('set-cookie')).toBeNull();
  });
});
