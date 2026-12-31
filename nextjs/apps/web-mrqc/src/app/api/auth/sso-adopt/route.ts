import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { SSO_COOKIE, SESSION_COOKIE } from '@/lib/cookies';
import {
  createSession,
  getSession,
  refreshSessionCookieHeader,
  sessionCookieHeader,
} from '@/lib/session';
import { adoptTargetFromRequest, validateSsoToken } from '@/lib/sso-adopt';

/**
 * GET /api/auth/sso-adopt?next=/... — nhận phiên SSO .NET đã đăng nhập
 * (dot-90, UALogin thí điểm). Chỉ THÊM route này; luồng login trực tiếp
 * (/api/auth/login) và session BFF giữ nguyên.
 *
 * - Đã có session BFF → 302 về đích ngay, kèm Set-Cookie gia hạn
 *   cookie trượt khi tới hạn throttle (vòng 4 S1 nối helper vòng
 *   3; nhánh về /login chưa xác thực thì không gia hạn).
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

export async function GET(req: NextRequest) {
  const target = adoptTargetFromRequest(req);
  const loginLocation = `/login?next=${encodeURIComponent(target)}`;

  if (getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    // Vòng 4 S1: phiên đã xác thực giữ nguyên (không mint mới)
    // nhưng cookie trình duyệt phải trượt đồng bộ server — trước
    // đây nhánh này không phát lại cookie nên trình duyệt xóa
    // cookie ở phút 30 từ lúc mint dù phiên server còn sống.
    // Helper tự throttle 60 giây, kẹp trần 12 giờ và fail-closed
    // khi production thiếu secret mạnh; chưa tới hạn thì null.
    return redirectTo(
      target,
      refreshSessionCookieHeader(req.cookies.get(SESSION_COOKIE)?.value) ?? undefined,
    );
  }
  const ssoToken = req.cookies.get(SSO_COOKIE)?.value;
  if (!ssoToken) return redirectTo(loginLocation);
  try {
    const operator = await validateSsoToken(ssoToken);
    if (!operator) return redirectTo(loginLocation);
    const session = createSession(operator);
    return redirectTo(
      target,
      sessionCookieHeader(session.id, session.expiresAt),
    );
  } catch (e) {
    // Lỗi bất ngờ (Redis sập...) — về form login, không crash luồng.
    console.error('[sso-adopt] failed:', friendlyErrorMessage(e, 'unknown'));
    return redirectTo(loginLocation);
  }
}
