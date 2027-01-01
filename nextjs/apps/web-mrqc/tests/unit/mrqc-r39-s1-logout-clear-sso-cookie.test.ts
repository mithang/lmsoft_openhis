import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { POST as logoutPOST } from '@/app/api/auth/logout/route';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { createSession, getSession } from '@/lib/session';

/**
 * Vòng 39 S1: đăng xuất trên máy dùng chung khi cookie SSO còn sống.
 * Trước vòng này logout chỉ hủy phiên BFF + xóa cookie phiên của
 * cổng MRQC, cookie SSO (`His.SSO_...`) vẫn còn trong trình duyệt
 * nên người kế tiếp mở trang được bảo vệ là middleware tự chuyển
 * sang sso-adopt và mint lại phiên đúng người vừa đăng xuất, không
 * cần mật khẩu — đăng xuất coi như không có tác dụng. Gốc .NET
 * RemoveCurrent() xóa cả cookie đăng nhập SSO; nay logout thành
 * công xóa thêm cookie SSO (Path=/, HttpOnly, SameSite=Lax,
 * Max-Age=0 như cookie gốc HttpWebHelper.WriteCookie). Request sai
 * dạng (400/415) vẫn giữ nguyên cả hai phiên như chốt cũ.
 * Không login thật, không ghi DB/Redis.
 */

const SSO_TOKEN = '11111111-2222-4333-8444-555555555555';

function logoutReq(
  sessionId: string,
  init: { query?: string; contentType?: string } = {},
): NextRequest {
  return new NextRequest(
    `http://127.0.0.1:3020/api/auth/logout${init.query ?? ''}`,
    {
      method: 'POST',
      headers: {
        'content-type': init.contentType ?? 'application/json',
        cookie: `${SESSION_COOKIE}=${sessionId}; ${SSO_COOKIE}=${SSO_TOKEN}`,
      },
    },
  );
}

function makeSession(): string {
  return createSession({
    userId: 'user-r39',
    userCode: '000039',
    userName: 'Người dùng vòng 39',
    topOrganizeId: 'org-r39',
  }).id;
}

describe('mrqc-r39-s1 đăng xuất xóa cả cookie SSO trên máy dùng chung', () => {
  it('logout thành công: hủy phiên BFF và xóa cả cookie phiên lẫn cookie SSO', async () => {
    const sessionId = makeSession();
    expect(getSession(sessionId)?.userCode).toBe('000039');

    const res = await logoutPOST(logoutReq(sessionId));

    expect(res.status).toBe(200);
    expect(getSession(sessionId)).toBeNull();
    const setCookies = res.headers.getSetCookie();
    expect(setCookies).toHaveLength(2);
    const clearSession = setCookies.find((c) => c.startsWith(`${SESSION_COOKIE}=`));
    const clearSso = setCookies.find((c) => c.startsWith(`${SSO_COOKIE}=`));
    expect(clearSession).toContain('Max-Age=0');
    expect(clearSession).toContain('Path=/');
    // Cookie SSO phải bị xóa thật, không chỉ phiên BFF: còn cookie
    // này thì sso-adopt mint lại phiên người cũ không cần mật khẩu.
    expect(clearSso).toBeDefined();
    expect(clearSso).toContain(`${SSO_COOKIE}=;`);
    expect(clearSso).toContain('HttpOnly');
    expect(clearSso).toContain('SameSite=Lax');
    expect(clearSso).toContain('Path=/');
    expect(clearSso).toContain('Max-Age=0');
    // Không echo token SSO vào header xóa cookie.
    expect(clearSso).not.toContain(SSO_TOKEN);
  });

  it('request sai dạng 400/415: giữ nguyên phiên BFF, không xóa cookie SSO', async () => {
    const sessionId = makeSession();

    const badQuery = await logoutPOST(logoutReq(sessionId, { query: '?dryRun=1' }));
    expect(badQuery.status).toBe(400);
    expect(getSession(sessionId)?.userCode).toBe('000039');
    expect(
      badQuery.headers.getSetCookie().some((c) => c.startsWith(`${SSO_COOKIE}=`)),
    ).toBe(false);

    const badType = await logoutPOST(
      logoutReq(sessionId, { contentType: 'text/plain' }),
    );
    expect(badType.status).toBe(415);
    expect(getSession(sessionId)?.userCode).toBe('000039');
    expect(
      badType.headers.getSetCookie().some((c) => c.startsWith(`${SSO_COOKIE}=`)),
    ).toBe(false);
  });
});
