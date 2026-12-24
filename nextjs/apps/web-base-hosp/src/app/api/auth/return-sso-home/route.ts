import { NextRequest, NextResponse } from 'next/server';
import { baseApiAppId } from '@/lib/env';
import { resolveSsoHomeUrl } from '@/lib/login-target';
import {
  SESSION_COOKIE,
  clearSessionCookieHeader,
  destroySession,
  getSession,
} from '@/lib/session';

/**
 * GET /api/auth/return-sso-home — A096 ReturnSSOHome (LoginController
 * gốc HOSP.Web, link "Về trang chủ" ở Home/Index): hủy phiên cổng
 * này (RemoveCurrent), xóa cookie `<AppId>_<UserCode>_LoginFlag` +
 * `<AppId>_LoginFromFlag`, rồi Redirect(SSOHomeHost); thiếu cấu hình
 * -> Login/Index. Khác OutLogin/Đăng xuất (chỉ về /login cổng này):
 * ReturnSSOHome đưa về trang chủ SSO, phiên SSO tự nó không bị hủy
 * ở gốc nên ở đây cũng không chạm cookie/Redis SSO — không đổi kiến
 * trúc SSO. SSOHomeHost phía Next là env SSO_URL, fail-closed qua
 * resolveSsoHomeUrl (sai/thiếu -> /login như gốc thiếu cấu hình).
 * Location SSO là tuyệt đối theo cấu hình vận hành (đúng gốc
 * Redirect(url)); Location /login tương đối để giữ host 127.0.0.1.
 * Residual: link UI "Về trang chủ" nằm ở Shell (ngoài phạm vi slice
 * này) — route sẵn sàng, wiring UI chờ vòng Shell.
 */
function clearCookieHeader(name: string): string {
  return `${name}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
}

export function GET(req: NextRequest) {
  const sessionId = req.cookies.get(SESSION_COOKIE)?.value;
  const operator = getSession(sessionId);
  destroySession(sessionId);

  const headers = new Headers({
    Location: resolveSsoHomeUrl(process.env.SSO_URL) ?? '/login',
    'Cache-Control': 'no-store',
  });
  headers.append('Set-Cookie', clearSessionCookieHeader());
  const appId = baseApiAppId();
  headers.append('Set-Cookie', clearCookieHeader(`${appId}_LoginFromFlag`));
  // UserCode vào tên cookie: chỉ khi là token an toàn cho header,
  // mã lạ/control thì bỏ qua xóa flag thay vì phát header hỏng.
  const userCode = operator?.userCode;
  if (userCode && /^[A-Za-z0-9._-]+$/.test(userCode)) {
    headers.append('Set-Cookie', clearCookieHeader(`${appId}_${userCode}_LoginFlag`));
  }
  return new NextResponse(null, { status: 302, headers });
}
