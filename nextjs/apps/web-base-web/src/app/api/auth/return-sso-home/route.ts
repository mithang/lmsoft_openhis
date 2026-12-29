import { NextRequest, NextResponse } from 'next/server';
import { baseApiAppId } from '@/lib/env';
import { clearSessionCookieHeader, destroySession, getSession, SESSION_COOKIE } from '@/lib/session';
import { isSafeCookieToken, resolveSsoHomeUrl } from '@/lib/sso-home';

/**
 * GET /api/auth/return-sso-home — Login/ReturnSSOHome gốc Base Web
 * (link "Về trang chủ" ở Views/Home/Index.cshtml, dot-3349 đóng mục
 * #7 PARTIAL của ma trận review100): hủy phiên cổng này
 * (RemoveCurrent), xóa cookie `<AppId>_<UserCode>_LoginFlag` +
 * `<AppId>_LoginFromFlag`, rồi Redirect(SSOHomeHost); thiếu cấu hình
 * -> Login/Index. Khác OutLogin/Đăng xuất (chỉ về /login cổng này):
 * ReturnSSOHome đưa về trang chủ SSO. Phiên SSO tự nó không bị hủy ở
 * gốc nên ở đây cũng không chạm cookie/Redis SSO — giữ nguyên kiến
 * trúc SSO, quay lại cổng này vẫn nhận phiên qua sso-adopt.
 * SSOHomeHost phía Next.js là env SSO_URL, fail-closed qua
 * resolveSsoHomeUrl (sai/thiếu -> /login như gốc thiếu cấu hình).
 * Link UI "Về trang chủ SSO" ở Shell.tsx bằng thẻ <a> thường —
 * không next/link để prefetch không GET hủy phiên.
 */
function clearCookieHeader(name: string): string {
  // Secure ở production khớp sessionCookieHeader/clearSessionCookieHeader.
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${name}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}

export async function GET(req: NextRequest) {
  const sessionId = req.cookies.get(SESSION_COOKIE)?.value;
  const operator = getSession(sessionId);
  destroySession(sessionId);

  const headers = new Headers({
    Location: resolveSsoHomeUrl(process.env.SSO_URL) ?? '/login',
    'Cache-Control': 'no-store',
  });
  headers.append('Set-Cookie', clearSessionCookieHeader());
  const appId = baseApiAppId();
  if (isSafeCookieToken(appId)) {
    headers.append('Set-Cookie', clearCookieHeader(`${appId}_LoginFromFlag`));
    const userCode = operator?.userCode;
    if (isSafeCookieToken(userCode)) {
      headers.append('Set-Cookie', clearCookieHeader(`${appId}_${userCode}_LoginFlag`));
    }
  }
  return new NextResponse(null, { status: 302, headers });
}
