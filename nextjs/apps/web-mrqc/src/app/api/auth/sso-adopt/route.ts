import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { SSO_COOKIE, SESSION_COOKIE } from '@/lib/cookies';
import {
  refreshSessionCookieHeader,
  sessionCookieHeader,
  withNoStore,
} from '@/lib/session';
import { adoptTargetFromRequest, resolveSsoAdoptSession } from '@/lib/sso-adopt';

/**
 * GET /api/auth/sso-adopt?next=/... — nhận phiên SSO .NET đã đăng nhập
 * (dot-90, UALogin thí điểm). Chỉ THÊM route này; luồng login trực tiếp
 * (/api/auth/login) và session BFF giữ nguyên.
 *
 * Vòng 33 S1: nối chốt đối chiếu danh tính SSO vòng 32
 * (resolveSsoAdoptSession) thay nhánh tắt cũ "có phiên BFF là về đích
 * ngay, không đọc cookie SSO" — nhánh cũ giữ danh tính người trước
 * trên máy dùng chung khi SSO đã đổi người. Nay:
 * - Phiên BFF cùng người với SSO hiện tại (hoặc không có cookie SSO /
 *   SSO hết hạn-bị đá-lỗi Redis mà phiên trực tiếp còn sống) → giữ
 *   nguyên phiên cũ, 302 về đích kèm Set-Cookie gia hạn cookie trượt
 *   khi tới hạn throttle (vòng 4 S1; nhánh về /login chưa xác thực
 *   thì không gia hạn).
 * - SSO đã đổi người, hoặc không chứng minh được cùng người
 *   (fail-closed) → hủy phiên BFF cũ, mint phiên mới đúng operator
 *   SSO, Set-Cookie, 302 về đích.
 * - Chưa có phiên BFF + cookie SSO hợp lệ (Redis `OHIS:<token>` còn
 *   sống, không SIDELINED) → mint session BFF như cũ, 302 về đích.
 * - Không có cookie SSO và không có phiên BFF, hoặc token hết hạn/bị
 *   đá/Redis lỗi mà không có phiên BFF → 302 về /login?next=...
 *   (không 500, người dùng vẫn đăng nhập trực tiếp được).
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
  // Vòng 74 S1: redirect nhận phiên mang Set-Cookie mint/gia hạn
  // nên luôn no-store, kể cả nhánh về form đăng nhập — cache
  // không giữ/phát lại id phiên cho người kế tiếp trên máy chung.
  return withNoStore(new NextResponse(null, { status: 302, headers }));
}

export async function GET(req: NextRequest) {
  const target = adoptTargetFromRequest(req);
  const loginLocation = `/login?next=${encodeURIComponent(target)}`;
  const sessionId = req.cookies.get(SESSION_COOKIE)?.value;

  try {
    const resolution = await resolveSsoAdoptSession({
      sessionId,
      ssoToken: req.cookies.get(SSO_COOKIE)?.value,
    });
    if (resolution.kind === 'keep') {
      // Phiên đã xác thực giữ nguyên (không mint mới) nhưng cookie
      // trình duyệt phải trượt đồng bộ server — helper tự throttle
      // 60 giây, kẹp trần 12 giờ và fail-closed khi production thiếu
      // secret mạnh; chưa tới hạn thì null, không Set-Cookie.
      return redirectTo(
        target,
        refreshSessionCookieHeader(sessionId) ?? undefined,
      );
    }
    if (resolution.kind === 'adopted') {
      return redirectTo(
        target,
        sessionCookieHeader(resolution.sessionId, resolution.expiresAt),
      );
    }
    return redirectTo(loginLocation);
  } catch (e) {
    // Lỗi bất ngờ (mint phiên khi production thiếu secret mạnh...) —
    // về form login, không crash luồng. Phiên cũ khác người đã bị
    // hủy trước mint nên không giữ lại danh tính đã biết là khác
    // người SSO (fail-closed ở lib vòng 32).
    console.error('[sso-adopt] failed:', friendlyErrorMessage(e, 'unknown'));
    return redirectTo(loginLocation);
  }
}
