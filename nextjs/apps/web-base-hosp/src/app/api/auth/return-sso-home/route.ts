import { NextRequest, NextResponse } from 'next/server';
import { SSO_COOKIE } from '@/lib/cookies';
import { baseApiAppId } from '@/lib/env';
import { resolveSsoHomeUrl } from '@/lib/login-target';
import { validateSsoToken } from '@/lib/sso-adopt';
import {
  SESSION_COOKIE,
  clearSessionCookieHeader,
  destroySessionPersisted,
  getSession,
  hydrateSession,
  sessionCookieSecureAttr,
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
 * Link UI "Về trang chủ SSO" wiring ở header trang chủ
 * (src/app/page.tsx, dot-2557 review86) bằng thẻ <a> thường ngoài
 * Shell.tsx — không next/link để prefetch không GET hủy phiên.
 */
function clearCookieHeader(name: string): string {
  // dot-2684: Secure ở production khớp sessionCookieHeader/
  // clearSessionCookieHeader (dot-539) — cookie flag đã set kèm
  // Secure thì header xóa cũng cần Secure mới chắc ghi đè được.
  // dot-2792: cùng tiêu chí Secure với session cookie (production/
  // app url https) — header xóa khớp thuộc tính cookie đã set ở
  // mọi chế độ deploy.
  return `${name}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${sessionCookieSecureAttr()}`;
}

export async function GET(req: NextRequest) {
  const sessionId = req.cookies.get(SESSION_COOKIE)?.value;
  // dot-2639: cookie BFF mất/record hết hạn (idle/restart) nhưng phiên
  // SSO còn sống thì lấy userCode từ SSO (validate như sso-adopt,
  // KHÔNG mint session mới vì route này hủy phiên) để vẫn xóa đúng
  // cookie `<AppId>_<UserCode>_LoginFlag` như gốc RemoveCurrent; SSO
  // chết/thiếu thì operator null, chỉ xóa cookie không cần userCode.
  // dot-2767: hydrate từ Redis trước (restart vẫn lấy đúng
  // userCode + ancestors họ), destroy bền phía store.
  await hydrateSession(sessionId);
  const current = getSession(sessionId);
  // dot-2732: destroy + tombstone TRƯỚC await validate lấy userCode
  // — adopt song song trình đúng id này trong lúc await không mint
  // hồi sinh phiên route này đang hủy (session.ts tombstone).
  // Redis lỗi vẫn redirect + xóa cookie như gốc RemoveCurrent,
  // retry hủy họ đã xếp; không giữ người dùng ở cổng này.
  await destroySessionPersisted(sessionId, { tombstone: true });
  const operator =
    current ??
    (await validateSsoToken(req.cookies.get(SSO_COOKIE)?.value ?? ''));

  const headers = new Headers({
    Location: resolveSsoHomeUrl(process.env.SSO_URL) ?? '/login',
    'Cache-Control': 'no-store',
  });
  headers.append('Set-Cookie', clearSessionCookieHeader());
  const appId = baseApiAppId();
  // dot-2684: appId từ env BASE_API_APP_ID cũng vào tên cookie như
  // userCode — chỉ khi token an toàn mới phát header flag; appId
  // chứa ';'/CRLF/khoảng trắng trước đây chèn thẳng vào Set-Cookie
  // (header injection, Headers.append ném TypeError -> 500). AppId
  // lạ thì bỏ qua xóa flag, vẫn xóa session + redirect như thường.
  const appIdSafe = /^[A-Za-z0-9._-]+$/.test(appId);
  if (appIdSafe) {
    headers.append('Set-Cookie', clearCookieHeader(`${appId}_LoginFromFlag`));
  }
  // UserCode vào tên cookie: chỉ khi là token an toàn cho header,
  // mã lạ/control thì bỏ qua xóa flag thay vì phát header hỏng.
  const userCode = operator?.userCode;
  if (appIdSafe && userCode && /^[A-Za-z0-9._-]+$/.test(userCode)) {
    headers.append('Set-Cookie', clearCookieHeader(`${appId}_${userCode}_LoginFlag`));
  }
  return new NextResponse(null, { status: 302, headers });
}
