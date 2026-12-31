import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { resolveMustChangePasswordFlag } from '@/lib/baseapi';
import { SSO_COOKIE, SESSION_COOKIE } from '@/lib/cookies';
import {
  MUST_CHANGE_PASSWORD_PATH,
  operatorMustChangeFlag,
  operatorMustChangePassword,
  withMustChangePassword,
} from '@/lib/must-change-password';
import {
  clearSessionCookieHeader,
  createSession,
  destroySession,
  getSession,
  refreshSessionCookieHeader,
  sessionCookieHeader,
} from '@/lib/session';
import { adoptTargetFromRequest, validateSsoToken } from '@/lib/sso-adopt';

/**
 * GET /api/auth/sso-adopt?next=/... — nhận phiên SSO .NET đã đăng nhập
 * (dot-96, UALogin — portal cuối cùng, 11/11). Chỉ THÊM route này; luồng login trực tiếp
 * (/api/auth/login) và session BFF giữ nguyên.
 *
 * - Đã có session BFF và không có cookie SSO → 302 về đích ngay.
 * - Vòng 31 S5 (residual vòng 30, mẫu web-base-hosp dot-2515 —
 *   UALogin AddCurrent): đã có session BFF mà cookie SSO validate
 *   ra người KHÁC (hoặc không chứng minh được cùng một người) thì
 *   hủy phiên cũ trước khi mint phiên mới đúng người SSO — đổi
 *   người ở SSO trên máy dùng chung không còn bị portal giữ danh
 *   tính cũ theo trượt. Cùng một người thì giữ nguyên phiên cũ.
 *   Cookie SSO thiếu/hết hạn/bị đá/Redis lỗi thì giữ session BFF
 *   còn sống (đăng nhập trực tiếp không bị đá vì cookie SSO cũ).
 * - Không có cookie SSO và không có session BFF → 302 về
 *   /login?next=... (đăng nhập bằng form).
 * - Cookie SSO hợp lệ (Redis `OHIS:<token>` còn sống, không SIDELINED) →
 *   mint session BFF từ OperatorModel đầy đủ, Set-Cookie, 302 về đích.
 * - Token hết hạn/bị đá/Redis lỗi và không có session BFF → 302 về
 *   /login?next=... (không 500, người dùng vẫn đăng nhập trực
 *   tiếp được).
 *
 * Location TƯƠNG ĐỐI (`/`, `/login?...`) — Next.js 15.5.4 suy host
 * `localhost` cho req.url/redirect (N-01); Location tuyệt đối sẽ đẩy
 * browser sang `localhost` và làm mất cookie host-bound 127.0.0.1.
 * Location tương đối được browser giải theo URL hiện tại (127.0.0.1) nên
 * cookie SSO + session BFF còn nguyên.
 */
function redirectTo(location: string, setCookie?: string): NextResponse {
  // Vòng 27 S5: redirect nhận phiên mang Set-Cookie phiên mới/
  // refresh nên kèm no-store — cache không giữ/phát lại id
  // phiên, kể cả nhánh về form đăng nhập.
  const headers: Record<string, string> = {
    Location: location,
    'Cache-Control': 'no-store',
  };
  if (setCookie) headers['Set-Cookie'] = setCookie;
  return new NextResponse(null, { status: 302, headers });
}

/**
 * Vòng 31 S5: cùng một người? Ưu tiên userId khi cả hai có (khác
 * userId là người khác dù trùng userCode), thiếu một phía mới đối
 * chiếu userCode. Không đủ cặp trường để chứng minh cùng người
 * thì false — fail-closed thay phiên theo danh tính SSO đã
 * validate, không giữ danh tính cũ chỉ vì không so được.
 */
function sameIdentity(
  a: { userId?: string | null; userCode?: string | null },
  b: { userId?: string | null; userCode?: string | null },
): boolean {
  const aId = a.userId?.trim() ?? '';
  const bId = b.userId?.trim() ?? '';
  if (aId && bId) return aId === bId;
  const aCode = a.userCode?.trim() ?? '';
  const bCode = b.userCode?.trim() ?? '';
  return Boolean(aCode && bCode && aCode === bCode);
}

export async function GET(req: NextRequest) {
  const target = adoptTargetFromRequest(req);
  const loginLocation = `/login?next=${encodeURIComponent(target)}`;

  const sessionId = req.cookies.get(SESSION_COOKIE)?.value;
  const current = getSession(sessionId);
  // Giữ phiên BFF hiện tại (chỉ khi record còn sống tại thời điểm
  // trả response — bị hủy song song trong lúc await validate thì
  // về login, không 302 về đích với cookie chết).
  const keepCurrentOrLogin = (): NextResponse => {
    if (!current || !getSession(sessionId)) {
      // Vòng 46 S1: cookie BFF trình kèm mà record đã chết thì
      // xóa luôn cookie chết trong response về /login — để lại
      // thì middleware cứ thấy cookie mà cho qua, requireOperator
      // lại chuyển sang adopt, và biểu mẫu đăng nhập mang theo
      // cookie chết tới lần mint kế tiếp. Không có cookie trình
      // kèm thì không phát Set-Cookie như cũ.
      return redirectTo(
        loginLocation,
        sessionId ? clearSessionCookieHeader() : undefined,
      );
    }
    // dot-3395: đã có phiên vẫn đồng bộ cookie trượt khi tới hạn
    // throttle — không mint phiên mới, không đổi đích.
    // Vòng 28 S2: phiên hạn chế must-change đi thẳng trang đổi
    // mật khẩu thay vì đích gốc (đích cũng bị guard chặn).
    const refresh = refreshSessionCookieHeader(sessionId);
    return redirectTo(
      operatorMustChangePassword(current)
        ? MUST_CHANGE_PASSWORD_PATH
        : target,
      refresh ?? undefined,
    );
  };
  const rawSsoToken = req.cookies.get(SSO_COOKIE)?.value;
  // Token toàn khoảng trắng tính như thiếu cookie SSO.
  const ssoToken = rawSsoToken?.trim() ? rawSsoToken : undefined;
  if (!ssoToken) return keepCurrentOrLogin();
  try {
    const operator = await validateSsoToken(ssoToken);
    // SSO hết hạn/bị đá: giữ phiên BFF trực tiếp còn sống, chưa
    // có phiên thì về form đăng nhập như cũ.
    if (!operator) return keepCurrentOrLogin();
    // Vòng 28 S2 (mẫu hosp dot-2887): cờ snapshot Redis hợp nhất
    // với enrich authoritative DB — authoritative boolean thắng
    // (false tường minh = đã tự đổi, không giữ hạn chế oan; true =
    // snapshot cũ thiếu cờ vẫn bị ép), enrich undefined giữ cờ
    // snapshot, cả hai absent -> false tường minh.
    // Vòng 44 S2: hợp nhất TRƯỚC lối tắt cùng danh tính ở dưới —
    // trước đây cùng một người là giữ nguyên phiên cũ, không
    // enrich, nên quản trị đặt lại mật khẩu tạm (DB bật cờ) mà
    // phiên BFF cũ còn sống thì cổng buộc đổi mật khẩu bị bỏ
    // qua tới hết trượt/trần 12 giờ, và ngược lại đã tự đổi ở
    // cổng khác (DB tắt cờ) vẫn bị hạn chế oan không tự lành.
    let authoritative: boolean | undefined;
    try {
      authoritative = await resolveMustChangePasswordFlag(operator);
    } catch {
      authoritative = undefined;
    }
    const samePerson = Boolean(
      current && sameIdentity(current, operator),
    );
    // Thiếu cả authoritative lẫn cờ snapshot: cùng danh tính
    // thì giữ cờ phiên cũ (không tự tắt hạn chế đang có, không
    // tự bật khi chưa bằng chứng); khác danh tính/chưa có
    // phiên thì false tường minh như vòng 28, cờ người cũ
    // không lây sang phiên mới.
    const resolvedFlag =
      authoritative ??
      operatorMustChangeFlag(operator) ??
      (samePerson && current
        ? operatorMustChangePassword(current)
        : false);
    // Cùng một người và cờ hợp nhất trùng cờ phiên cũ: giữ
    // nguyên phiên cũ (không mint, không đổi id). Kiểm lại
    // record sau await enrich — record mất trong lúc chờ thì
    // rơi xuống mint mới từ token SSO hợp lệ đã trình, không
    // về login oan. Cờ lệch thì mint phiên mới đúng cờ kèm
    // operator SSO mới nhất ở dưới.
    if (
      samePerson &&
      current &&
      resolvedFlag === operatorMustChangePassword(current) &&
      getSession(sessionId)
    ) {
      return keepCurrentOrLogin();
    }
    const resolved = withMustChangePassword(operator, resolvedFlag);
    // Vòng 31 S5: hủy phiên cũ TRƯỚC khi mint — người khác (hoặc
    // không chứng minh được cùng người) không còn id cũ sống song
    // song, cờ must-change của người cũ không lây sang phiên mới;
    // mint lỗi sau đó thì catch về login chứ không giữ danh tính
    // cũ đã biết là khác người SSO.
    if (current) destroySession(sessionId);
    const session = createSession(resolved);
    return redirectTo(
      operatorMustChangePassword(resolved)
        ? MUST_CHANGE_PASSWORD_PATH
        : target,
      sessionCookieHeader(session.id, session.expiresAt),
    );
  } catch (e) {
    // Lỗi bất ngờ (Redis sập...) — không crash luồng: phiên BFF
    // còn sống thì giữ nguyên như nhánh SSO chết ở trên, chưa có
    // phiên (hoặc phiên cũ đã hủy trước mint lỗi) thì về login.
    console.error('[sso-adopt] thất bại:', friendlyErrorMessage(e, 'không rõ lỗi'));
    return keepCurrentOrLogin();
  }
}
