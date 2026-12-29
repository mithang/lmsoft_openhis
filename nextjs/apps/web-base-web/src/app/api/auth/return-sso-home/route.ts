import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { baseApiAppId } from '@/lib/env';
import {
  clearSessionCookieHeader,
  destroySession,
  getSession,
} from '@/lib/session';
import { validateSsoToken } from '@/lib/sso-adopt';
import {
  clearFlagCookieHeader,
  isSafeCookieToken,
  resolveSsoHomeUrl,
} from '@/lib/sso-home';

/**
 * GET /api/auth/return-sso-home — mục #7 ma trận review100
 * (`Login/ReturnSSOHome` gốc Base Web, PARTIAL -> đóng ở dot-3352):
 * hủy phiên BFF cổng này, xóa cookie `<AppId>_<UserCode>_LoginFlag`
 * + `<AppId>_LoginFromFlag`, rồi chuyển về trang chủ SSO
 * (SSOHomeHost = env SSO_URL, fail-closed thiếu/sai -> `/login`).
 *
 * Khác Đăng xuất (`POST /api/auth/logout`, chỉ về `/login` cổng này):
 * ReturnSSOHome đưa người dùng về cổng đăng nhập chung để chọn cổng
 * khác. Phiên SSO (cookie + Redis) KHÔNG bị chạm — đúng gốc và giữ
 * nguyên kiến trúc SSO; quay lại cổng này vẫn tự nhận phiên qua
 * sso-adopt. Nút "Về trang chủ SSO" ở LogoutButton bằng thẻ <a>
 * thường (không next/link) để prefetch không GET hủy phiên.
 */
export async function GET(req: NextRequest) {
  const sessionId = req.cookies.get(SESSION_COOKIE)?.value;
  const current = getSession(sessionId);
  // Hủy phiên TRƯỚC await validate SSO — adopt song song trình đúng
  // id này trong lúc await không hồi sinh phiên đang hủy.
  destroySession(sessionId);
  // Cookie BFF mất/hết hạn nhưng phiên SSO còn sống thì lấy userCode
  // từ SSO (validate như sso-adopt, KHÔNG mint session mới vì route
  // này hủy phiên) để vẫn xóa đúng cookie LoginFlag như gốc.
  const operator =
    current ??
    (await validateSsoToken(req.cookies.get(SSO_COOKIE)?.value ?? '').catch(
      () => null,
    ));

  const headers = new Headers({
    Location: resolveSsoHomeUrl(process.env.SSO_URL) ?? '/login',
    'Cache-Control': 'no-store',
  });
  headers.append('Set-Cookie', clearSessionCookieHeader());
  const appId = baseApiAppId();
  // AppId/userCode vào tên cookie: chỉ token an toàn mới phát header
  // (chống header injection qua env/mã lạ), còn lại bỏ qua xóa flag,
  // vẫn hủy session + redirect như thường.
  if (isSafeCookieToken(appId)) {
    headers.append('Set-Cookie', clearFlagCookieHeader(`${appId}_LoginFromFlag`));
    if (isSafeCookieToken(operator?.userCode)) {
      headers.append(
        'Set-Cookie',
        clearFlagCookieHeader(`${appId}_${operator.userCode}_LoginFlag`),
      );
    }
  }
  return new NextResponse(null, { status: 302, headers });
}
