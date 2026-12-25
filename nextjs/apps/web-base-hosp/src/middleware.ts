import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import {
  LEGACY_REDIRECT_HEADER,
  LEGACY_REDIRECT_PATH,
  resolveLegacyRedirect,
} from '@/lib/legacy-route-redirects';
import { checkSameOrigin, isMutatingMethod } from '@/lib/csrf';

/**
 * Route protection (lớp 1 — nhanh): mọi route trừ /login, /api/auth/*,
 * /api/health (exact-match) và asset tĩnh đều yêu cầu có cookie session.
 * Lớp 2 (chắc chắn): page/API route
 * tự validate session qua getSession() (hết hạn/sliding) — middleware KHÔNG
 * tự nó là đủ, vì middleware không đọc được store in-memory.
 *
 * N-01 (đã verify live): Next.js 15.5.4 tự suy ra host là `localhost` cho
 * req.url/redirect (bất kể Host header, --hostname hay HOSTNAME env).
 * - API không cookie -> 401 JSON (không redirect).
 * - Page không cookie -> REWRITE sang /login (không redirect): browser giữ
 *   nguyên address bar (127.0.0.1:3000) nên cookie SSO host-bound 127.0.0.1
 *   không vỡ. Nhược: URL vẫn hiển thị `/` trong lúc ở trang login.
 *
 * dot-95 (UALogin Base HOSP — theo mẫu dot-84 đã chốt và merge ở web-sso, đã
 * áp dụng ở dot-87 CIS / dot-88 PDS / dot-89 Sett / dot-90 MRQC / dot-91 OR /
 * dot-92 MRMS / dot-93 Herp / dot-94 EMR; brief vòng này cho phép sửa
 * middleware của riêng web-base-hosp): page không session BFF nhưng CÓ cookie
 * SSO .NET -> REWRITE sang /api/auth/sso-adopt?next=<đường gốc> để route adopt
 * validate phiên SSO và mint session BFF. REWRITE (không redirect) để browser
 * giữ nguyên host 127.0.0.1 — cookie SSO host-bound vẫn đi kèm sang route
 * adopt; route adopt trả 302 với Location TƯƠNG ĐỐI nên cũng không vỡ host.
 * Không có cookie SSO -> rewrite /login như cũ. Fix deep link dot-91: rewrite
 * làm mất `?next=` ở `req.nextUrl` của route handler nên mang đích theo bằng
 * header request `x-adopt-next` (route adopt đọc làm dự phòng — xem
 * adoptTargetFromRequest).
 *
 * dot-2519 (X-05, đóng residual dot-2416/2418): /api/* thiếu cookie BFF
 * nhưng CÓ cookie SSO -> cho qua tới route thay vì 401 ngay, để guard
 * lớp 2 getOrAdoptSession validate phiên SSO thật và adopt/mint cookie
 * BFF mới (cookie BFF bị browser xóa sau 30 phút idle hoặc BFF restart
 * mất store in-memory mà SSO còn sống thì không còn 401 oan). Thiếu cả
 * hai cookie -> 401 như cũ. Middleware chỉ kiểm HIỆN DIỆN cookie (edge
 * không đọc được store/Redis) nên cho qua theo cookie SSO không yếu hơn
 * cookie BFF giả hiện nay — lớp 2 mới là nơi validate, SSO chết/giả vẫn
 * 401 trần ở route, không mint, không upstream. Audit dot-2519: mọi
 * /api route ngoài /api/auth/* + /api/health đều có guard lớp 2
 * (base dispatch, 19 route dot-2418, 11 route dot-2519, auth/session,
 * return-sso-home). Vẫn KHÔNG refresh Set-Cookie ở middleware (refresh
 * mù gia hạn cookie chết/giả, dot-2390).
 *
 * dot-2537 (X-01): URL MVC gốc đã chứng minh -> 307 sang route Next
 * trước session, chỉ GET/HEAD, fail-closed. dot-2543 (r81): Location
 * tương đối từ middleware làm standalone 500 ERR_INVALID_URL.
 * dot-2549 (r83): Location tuyệt đối từ NEXT_PUBLIC_APP_URL vẫn bị
 * standalone viết lại host thành localhost trên wire (r85) — mất
 * cookie host-bound 127.0.0.1. dot-2555 (fix r85): middleware không
 * sinh Location nữa, REWRITE nội bộ tới /api/legacy-redirect mang
 * pathname gốc qua header x-legacy-path (ghi đè header client, mẫu
 * x-adopt-next); handler re-resolve từ bảng legacy rồi trả 307
 * Location TƯƠNG ĐỐI + no-store (mẫu sso-adopt PASS live). Route
 * handler exempt session exact-match như /api/health; CSRF method
 * ghi vẫn kiểm trước exempt, handler chỉ GET/HEAD.
 * dot-2538 (X-10): CSRF Origin/Referer fail-closed cho method ghi
 * tới /api/*, kiểm trước exempt/session; GET không đổi.
 * dot-2561 (X-01, defect live r87): X-Forwarded-Proto https làm
 * req.url thành https://localhost:... (Next suy initProtocol từ
 * forwarded-proto, host localhost), rewrite thừa hưởng https lệch
 * origin initUrl https://127.0.0.1:... nên router coi là external
 * và proxy TLS vào chính standalone plain-HTTP -> 500 EPROTO. Sau
 * reverse-proxy TLS forwarded-proto=https là bình thường. Fix:
 * rewrite nội bộ ép protocol http (standalone plain-HTTP sau proxy;
 * Location handler tương đối nên browser/proxy giữ https + host
 * cookie bên ngoài) và gỡ forwarded-* khỏi hop nội bộ.
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (resolveLegacyRedirect(pathname, req.method)) {
    // dot-2555: rewrite nội bộ tới handler, KHÔNG sinh Location ở
    // middleware (standalone viết lại host trên wire, r85). Mang
    // pathname gốc (không query) qua header request, ghi đè header
    // client gửi; handler re-resolve từ bảng legacy đã validate.
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set(LEGACY_REDIRECT_HEADER, pathname);
    // dot-2561: hop nội bộ là plain-HTTP của chính standalone, không
    // phải origin TLS bên ngoài — gỡ forwarded-* để hop hai không tự
    // nhận https/host lạ (handler không đọc các header này).
    for (const name of [
      'x-forwarded-proto',
      'x-forwarded-host',
      'x-forwarded-port',
      'forwarded',
    ]) {
      requestHeaders.delete(name);
    }
    // dot-2561: ép http cho rewrite nội bộ. req.url thừa hưởng
    // https từ X-Forwarded-Proto (reverse-proxy TLS) trong khi
    // standalone nghe plain-HTTP; giữ https thì router proxy TLS
    // vào chính nó -> 500 EPROTO (live r87). Host/port vẫn từ
    // req.url do Next dựng (localhost, không tin Host/forwarded
    // client) nên không open-redirect; 307 tương đối của handler
    // giữ nguyên scheme/host cookie phía browser.
    const rewriteUrl = new URL(LEGACY_REDIRECT_PATH, req.url);
    rewriteUrl.protocol = 'http:';
    return NextResponse.rewrite(rewriteUrl, {
      request: { headers: requestHeaders },
    });
  }
  if (pathname.startsWith('/api/') && isMutatingMethod(req.method)) {
    if (!checkSameOrigin(req.headers).ok) {
      return NextResponse.json(
        {
          ok: false,
          kind: 'CSRF_ORIGIN_FORBIDDEN',
          error: 'Yêu cầu bị chặn vì nguồn gửi không cùng cổng. Tải lại trang và thử lại.',
        },
        // dot-2707: response chặn auth/CSRF no-store như auth route
        // (dot-2684/2691) — cache trung gian không giữ lại.
        { status: 403, headers: { 'Cache-Control': 'no-store' } },
      );
    }
  }
  if (
    pathname === '/login' ||
    pathname === '/api/health' ||
    pathname === LEGACY_REDIRECT_PATH ||
    pathname.startsWith('/api/auth/') ||
    pathname.startsWith('/_next/') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next();
  }
  // dot-2707: cookie toàn khoảng trắng là không có cookie
  // (IsNullOrWhiteSpace gốc; session-adopt/sso-adopt đã trim như vậy)
  // — trước đây giá trị trắng truthy nên page qua thẳng middleware
  // (RSC adopt mồ côi không Set-Cookie mỗi render thay vì rewrite
  // sso-adopt cấp cookie thật) và /api trắng cả hai vẫn qua lớp 2.
  const hasSessionCookie = Boolean(req.cookies.get(SESSION_COOKIE)?.value?.trim());
  const hasSsoCookie = Boolean(req.cookies.get(SSO_COOKIE)?.value?.trim());
  if (!hasSessionCookie) {
    if (pathname.startsWith('/api/')) {
      // dot-2519: có cookie SSO thì để guard lớp 2 của route adopt/401;
      // thiếu cả hai mới 401 ngay tại middleware như cũ.
      if (hasSsoCookie) return NextResponse.next();
      return NextResponse.json(
        { ok: false, error: 'Phiên đăng nhập không hợp lệ' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    if (hasSsoCookie) {
      const adopt = new URL('/api/auth/sso-adopt', req.url);
      adopt.searchParams.set('next', pathname + req.nextUrl.search);
      // Rewrite làm mất searchParams đặt trên URL (chứng minh live
      // 2026-12-13 ở dot-91: deep link rơi về `/`) — mang đích theo bằng header
      // request, route adopt đọc làm dự phòng (xem adoptTargetFromRequest).
      const requestHeaders = new Headers(req.headers);
      requestHeaders.set('x-adopt-next', pathname + req.nextUrl.search);
      return NextResponse.rewrite(adopt, { request: { headers: requestHeaders } });
    }
    return NextResponse.rewrite(new URL('/login', req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
