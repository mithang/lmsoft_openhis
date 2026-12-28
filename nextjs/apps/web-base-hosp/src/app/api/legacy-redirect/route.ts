import { NextRequest, NextResponse } from 'next/server';
import {
  GUEST_LOGIN_NEXT_HEADER,
  LEGACY_NEXT_HEADER,
  LEGACY_REDIRECT_HEADER,
  LEGACY_SLASH_TARGET_HEADER,
  resolveLegacyLoginAction,
  resolveLegacyRedirect,
  validateTrailingSlashRedirect,
} from '@/lib/legacy-route-redirects';
import { resolveAdoptTarget } from '@/lib/login-target';

/**
 * GET|HEAD /api/legacy-redirect — đích rewrite nội bộ của middleware
 * cho URL MVC gốc (dot-2555, X-01 wire-host).
 *
 * Vì sao handler riêng: Location do middleware sinh bị Next
 * standalone viết lại host thành `localhost` trên wire (live r83/r85,
 * mất cookie host-bound 127.0.0.1), còn Location tương đối từ
 * middleware thì 500 ERR_INVALID_URL (r81). Route handler trả 307
 * Location TƯƠNG ĐỐI thì browser tự giải theo host hiện tại — đúng
 * mẫu sso-adopt 302 đã PASS live.
 *
 * An toàn: đích CHỈ từ bảng legacy-route-redirects đã validate
 * (hoặc canonical slash-cuối dot-2997 re-validate từ chính
 * pathname gốc), re-resolve từ pathname gốc ở header x-legacy-path
 * (middleware ghi đè header client). Không nhận query dest/next tự
 * do ngoài đích canonical đó, không đọc
 * Host/forwarded/config — gọi thẳng handler kèm header giả cũng chỉ
 * tới được đích trong bảng; ngoài bảng/thiếu header -> 404, không
 * Location. Chỉ GET/HEAD (method khác Next trả 405; CSRF middleware
 * vẫn chặn method ghi cross-origin trước exempt). Không session:
 * redirect legacy chạy trước session như dot-2537, đích tự guard.
 * dot-3054: cùng handler còn nhận nhánh khách chưa đăng nhập
 * (x-guest-login-next, không kèm x-legacy-path) trả 307 tương đối
 * /login?next=<đích nội bộ đã validate> — xem legacyRedirect.
 */
function legacyRedirect(req: NextRequest): NextResponse {
  const legacyPath = req.headers.get(LEGACY_REDIRECT_HEADER);
  // dot-3054 (pilot vòng 95): khách chưa đăng nhập GET/HEAD trang
  // trong — middleware rewrite nội bộ tới đây mang đích gốc qua
  // x-guest-login-next (ghi đè, kèm x-legacy-path rỗng tường minh).
  // Chỉ nhận nhánh khách khi không có legacyPath: request legacy
  // thật (middleware đặt x-legacy-path) thắng header khách giả.
  // Đích re-validate bằng resolveAdoptTarget (chỉ path nội bộ, cắt
  // access_token, đích auth/login-action về `/`); đích là chính
  // /login thì về `/` tránh vòng next=/login. Gọi thẳng handler kèm
  // header giả cũng chỉ tới /login?next=<nội bộ>. Trả 307 Location
  // tương đối + no-store như nhánh legacy dưới.
  const guestNext = req.headers.get(GUEST_LOGIN_NEXT_HEADER);
  if (guestNext !== null && !legacyPath) {
    const resolved = resolveAdoptTarget(guestNext);
    const next =
      resolved === '/login' ||
      resolved.startsWith('/login?') ||
      resolved.startsWith('/login#')
        ? '/'
        : resolved;
    return new NextResponse(null, {
      status: 307,
      headers: {
        Location: `/login?next=${encodeURIComponent(next)}`,
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
      },
    });
  }
  // dot-2962: /Login và /Login/Index kèm returnUrl — đích /login
  // kèm next đã map ở middleware (x-legacy-next). Re-validate tại
  // handler: next chỉ path nội bộ qua resolveAdoptTarget (gọi thẳng
  // handler kèm header giả cũng chỉ tới /login?next=<nội bộ>, đúng
  // bề mặt tự gõ URL đó). /login trần không qua bảng legacy
  // (resolveLegacyRedirect trả null tránh vòng) nên nhận diện riêng.
  // dot-2976: nhận diện Index mọi case/id/encoded variant bằng
  // chính resolver middleware dùng, không so chuỗi exact nữa.
  const legacyNext = req.headers.get(LEGACY_NEXT_HEADER);
  if (
    legacyPath !== null &&
    resolveLegacyLoginAction(legacyPath) === 'index' &&
    legacyNext !== null
  ) {
    const next = resolveAdoptTarget(legacyNext);
    return new NextResponse(null, {
      status: 307,
      headers: {
        Location: `/login?next=${encodeURIComponent(next)}`,
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
      },
    });
  }
  const legacyDestination = legacyPath
    ? resolveLegacyRedirect(legacyPath, req.method)
    : null;
  // dot-2997 (r172): page thường slash-cuối — middleware mang
  // đích canonical qua x-legacy-slash-target sau khi router tắt
  // 308 (skipTrailingSlashRedirect). Bảng legacy thắng trước
  // (/Duty/Index/ về đích Next, không canonical /Duty/Index);
  // đích slash re-validate tại handler: đúng canonical của
  // legacyPath, page nội bộ, sạch access_token — header giả cũng
  // chỉ tới được canonical của path tự khai, sai thì 404 dưới.
  const destination =
    legacyDestination ??
    validateTrailingSlashRedirect(
      legacyPath,
      req.headers.get(LEGACY_SLASH_TARGET_HEADER),
    );
  if (!destination) {
    return NextResponse.json(
      { ok: false, error: 'Không tìm thấy trang' },
      { status: 404, headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } },
    );
  }
  return new NextResponse(null, {
    status: 307,
    headers: { Location: destination, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
  });
}

export function GET(req: NextRequest): NextResponse {
  return legacyRedirect(req);
}

export function HEAD(req: NextRequest): NextResponse {
  return legacyRedirect(req);
}
