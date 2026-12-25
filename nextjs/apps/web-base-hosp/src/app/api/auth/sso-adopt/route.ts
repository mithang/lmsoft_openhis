import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { SSO_COOKIE, SESSION_COOKIE } from '@/lib/cookies';
import { createSession, destroySession, getSession, refreshSessionCookieHeader, sessionCookieHeader } from '@/lib/session';
import { adoptTargetFromRequest, validateSsoToken } from '@/lib/sso-adopt';

/**
 * GET /api/auth/sso-adopt?next=/... — nhận phiên SSO .NET đã đăng nhập
 * (dot-95, UALogin). Chỉ THÊM route này; luồng login trực tiếp
 * (/api/auth/login) và session BFF giữ nguyên.
 *
 * - Đã có session BFF → 302 về đích ngay, trừ khi cookie SSO validate
 *   ra danh tính KHÁC (dot-2515, UALogin gốc: phiên hiện tại trùng
 *   token thì giữ, token khác hợp lệ thì AddCurrent thay danh tính) —
 *   đổi người ở SSO không còn bị portal giữ danh tính cũ theo sliding.
 *   Cookie SSO hết hạn/bị đá thì giữ session BFF (login trực tiếp
 *   không bị đá vì cookie SSO cũ).
 * - Không có cookie SSO → 302 về /login?next=... (đăng nhập bằng form).
 * - Cookie SSO hợp lệ (Redis `OHIS:<token>` còn sống, không SIDELINED) →
 *   mint session BFF từ OperatorModel đầy đủ, Set-Cookie, 302 về đích.
 * - Token hết hạn/bị đá/Redis lỗi → 302 về /login?next=... (không 500,
 *   người dùng vẫn đăng nhập trực tiếp được).
 *
 * Location TƯƠNG ĐỐI (`/`, `/login?...`) — Next.js 15.5.4 suy host
 * `localhost` cho req.url/redirect (N-01); Location tuyệt đối sẽ đẩy
 * browser sang `localhost` và làm mất cookie host-bound 127.0.0.1.
 * Location tương đối được browser giải theo URL hiện tại (127.0.0.1) nên
 * cookie SSO + session BFF còn nguyên.
 */
function redirectTo(location: string, setCookie?: string): NextResponse {
  const headers: Record<string, string> = { Location: location };
  if (setCookie) headers['Set-Cookie'] = setCookie;
  return new NextResponse(null, { status: 302, headers });
}

/** Cùng một người? Ưu tiên UserId khi cả hai có, else UserCode. */
function sameIdentity(
  a: { userId?: string | null; userCode?: string | null },
  b: { userId?: string | null; userCode?: string | null },
): boolean {
  if (a.userId && b.userId) return a.userId === b.userId;
  return Boolean(a.userCode && b.userCode && a.userCode === b.userCode);
}

export async function GET(req: NextRequest) {
  const target = adoptTargetFromRequest(req);
  const loginLocation = `/login?next=${encodeURIComponent(target)}`;
  const sessionId = req.cookies.get(SESSION_COOKIE)?.value;
  const current = getSession(sessionId);
  const ssoToken = req.cookies.get(SSO_COOKIE)?.value;

  if (current && !ssoToken) {
    // dot-2390 (D1): đã có session BFF sống thì refresh Max-Age cookie theo
    // sliding (throttle 60s; chưa đến hạn thì header undefined như cũ).
    return redirectTo(
      target,
      refreshSessionCookieHeader(sessionId) ?? undefined,
    );
  }
  if (!ssoToken) return redirectTo(loginLocation);
  try {
    const operator = await validateSsoToken(ssoToken);
    if (!operator) {
      // SSO chết/bị đá: session BFF trực tiếp còn sống thì giữ nguyên
      // (không đá người dùng), không có session mới về form login.
      return current
        ? redirectTo(target, refreshSessionCookieHeader(sessionId) ?? undefined)
        : redirectTo(loginLocation);
    }
    if (current && sameIdentity(current, operator)) {
      return redirectTo(
        target,
        refreshSessionCookieHeader(sessionId) ?? undefined,
      );
    }
    // Chưa có session, hoặc SSO là người khác (UALogin AddCurrent thay
    // danh tính): hủy session cũ trước khi mint session mới.
    if (current) destroySession(sessionId);
    const session = createSession(operator, 'sso');
    return redirectTo(
      target,
      sessionCookieHeader(session.id, session.expiresAt),
    );
  } catch (e) {
    // Lỗi bất ngờ (Redis sập...) — về form login, không crash luồng;
    // session BFF còn sống thì giữ nguyên như nhánh SSO chết ở trên.
    console.error('[sso-adopt] failed:', friendlyErrorMessage(e, 'unknown'));
    return current ? redirectTo(target) : redirectTo(loginLocation);
  }
}
