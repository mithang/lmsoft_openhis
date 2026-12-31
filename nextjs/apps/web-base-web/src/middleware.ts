import { NextRequest, NextResponse } from 'next/server';
import { CURRENT_PATH_HEADER, SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import {
  checkDestructiveGet,
  checkSameOrigin,
  checkSsoAdoptGet,
  isAdoptNavigation,
  isMutatingMethod,
} from '@/lib/csrf';
import { applySecurityHeaders } from '@/lib/security-headers';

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
 * dot-96 (UALogin Base Web — theo mẫu dot-84 đã chốt và merge ở web-sso, đã
 * áp dụng ở dot-87 CIS / dot-88 PDS / dot-89 Sett / dot-90 MRQC / dot-91 OR /
 * dot-92 MRMS / dot-93 Herp / dot-94 EMR / dot-95 Base HOSP; brief vòng này
 * cho phép sửa middleware của riêng web-base-web): page không session BFF
 * nhưng CÓ cookie SSO .NET -> REWRITE sang /api/auth/sso-adopt?next=<đường gốc>
 * để route adopt validate phiên SSO và mint session BFF. REWRITE (không
 * redirect) để browser giữ nguyên host 127.0.0.1 — cookie SSO host-bound vẫn
 * đi kèm sang route adopt; route adopt trả 302 với Location TƯƠNG ĐỐI nên
 * cũng không vỡ host. Không có cookie SSO -> rewrite /login như cũ. Fix deep
 * link dot-91: rewrite làm mất `?next=` ở `req.nextUrl` của route handler nên
 * mang đích theo bằng header request `x-adopt-next` (route adopt đọc làm dự
 * phòng — xem adoptTargetFromRequest).
 *
 * dot-3388 (vòng 8 slice 1/6): asset nhận diện dot-3377
 * (/icon.svg, /apple-icon.png từ src/app, /manifest.webmanifest từ
 * src/app/manifest.ts, cùng 3 PNG public mà manifest tham chiếu
 * /icon-192.png, /icon-512.png, /icon-maskable-512.png) chưa vào
 * exempt nên khách bị rewrite về thân /login 200 text/html thay vì
 * đúng content-type (image/svg+xml, image/png,
 * application/manifest+json do Next tự phục vụ theo quy ước file).
 * Senior tự approve theo tiền lệ web-base-hosp dot-3050/3115:
 * exempt exact-match từng asset trong middleware, cố ý KHÔNG thêm
 * matcher prefix để biến thể slash/case/prefix lạ vẫn fail-closed
 * về /login (hoặc sso-adopt khi có cookie SSO) thay vì lọt qua
 * matcher; matcher giữ nguyên loại trừ _next/static, _next/image,
 * favicon.ico. Không mở trang/API trong nào — khóa dot3388 test.
 */

/**
 * Vòng 48 S4: hai header nội bộ chỉ middleware được đặt —
 * x-adopt-next (route sso-adopt đọc làm đích dự phòng) và
 * CURRENT_PATH_HEADER (requireOperator đọc làm deep link khi
 * phiên chết). Trước đây chỉ nhánh rewrite adopt/trang có
 * cookie phiên mới ghi đè; nhánh exempt, API có phiên và
 * rewrite /login để giá trị client tự khai đi nguyên vẹn tới
 * handler/trang đích như thể middleware đã đặt. Mọi nhánh qua
 * thẳng/rewrite vì thế đều dựng request headers qua helper
 * này: xóa cả hai, rồi chỉ đặt lại giá trị thật ở đúng nhánh
 * cần. Next server xóa header gốc không nằm trong danh sách
 * ghi đè của middleware, nên vắng mặt ở đây là bị chặn thật.
 */
const INTERNAL_REQUEST_HEADERS = ['x-adopt-next', CURRENT_PATH_HEADER] as const;

function requestHeadersWithoutInternal(
  req: NextRequest,
  internal?: readonly [string, string],
): Headers {
  const headers = new Headers(req.headers);
  for (const name of INTERNAL_REQUEST_HEADERS) headers.delete(name);
  if (internal) headers.set(internal[0], internal[1]);
  return headers;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // Vòng 40 S5: mọi nhánh response (qua thẳng, rewrite /login,
  // rewrite sso-adopt, 401, 403 CSRF) đều qua secure() để gắn
  // header bảo mật tập trung — hợp đồng ở lib/security-headers.ts.
  // Header trên response middleware được Next hợp nhất vào
  // response cuối của trang/API, nên một điểm gắn này phủ cả
  // route handler không tự khai header.
  const secure = (res: NextResponse): NextResponse =>
    applySecurityHeaders(res, req.headers, req.nextUrl.protocol);
  // Vòng 29 S5 (mẫu web-base-hosp X-10 dot-2538): request ghi
  // phải cùng nguồn — kiểm TRƯỚC mọi exempt để đăng nhập/đăng
  // xuất cũng không bị CSRF same-site (cookie Lax vẫn đi kèm
  // POST cổng khác cùng host/subdomain). Vòng 30 S1 mở rộng từ
  // "/api/*" sang MỌI path: "/api" thiếu slash, path mã hóa
  // (/%61pi/base, /api%2fbase, //api/base) và POST ngoài /api
  // (server action/page handler tương lai) trước đây bỏ qua kiểm
  // Origin, an toàn phụ thuộc cách Next chuẩn hóa path khi định
  // tuyến. Cổng này không có hợp đồng ghi cross-origin hợp lệ
  // (không webhook/callback; mọi fetch ghi của giao diện cùng
  // cổng) nên method ghi mọi path đều fail-closed như nhau.
  // GET/HEAD thường giữ nguyên guard phiên cũ, trừ route hủy
  // phiên return-sso-home ở dưới; response chặn không echo
  // header client khai, kèm no-store như response auth.
  const csrfForbidden = () =>
    secure(
      NextResponse.json(
        {
          ok: false,
          kind: 'CSRF_ORIGIN_FORBIDDEN',
          error: 'Yêu cầu bị chặn vì nguồn gửi không cùng cổng. Tải lại trang và thử lại.',
        },
        { status: 403, headers: { 'Cache-Control': 'no-store' } },
      ),
    );
  if (isMutatingMethod(req.method)) {
    const verdict = checkSameOrigin(req.headers);
    if (!verdict.ok) return csrfForbidden();
  }
  // Vòng 30 S1: GET/HEAD /api/auth/return-sso-home hủy phiên
  // BFF + xóa cookie (HEAD tự suy từ GET) — route đọc phá trạng
  // thái duy nhất, img same-site/điều hướng cross-site gọi hộ
  // là logout CSRF (cookie Lax vẫn đi kèm cả hai). So path sau
  // giải mã để biến thể mã hóa không lách; hợp đồng header ở
  // checkDestructiveGet (lib/csrf.ts).
  if (req.method === 'GET' || req.method === 'HEAD') {
    let decodedPathname = pathname;
    try {
      decodedPathname = decodeURIComponent(pathname);
    } catch {
      // Path mã hóa hỏng: giữ nguyên để so exact, không nới.
    }
    // Vòng 54 S5: chuẩn hóa trước khi so exact hai route phá
    // trạng thái — slash lặp (`//api/auth/...`,
    // `/api//auth/...`), gạch chéo ngược và đoạn chấm lộ ra
    // sau giải mã (`/api/auth/%2e%2e/auth/...`) không khớp
    // exact nên trước đây bỏ qua kiểm Sec-Fetch-Site, trong
    // khi Next tự chuẩn hóa slash lặp/gạch chéo ngược về
    // route thật bằng redirect 308 và proxy cũng có thể
    // chuẩn hóa nội bộ về đúng handler. An toàn của đường
    // hủy/đổi phiên không được phụ thuộc vòng chuẩn hóa thứ
    // hai có qua lại middleware hay không: biến thể chuẩn
    // hóa về đúng hai route này thì xét CSRF như đường
    // chuẩn, điều hướng cùng cổng vẫn qua như cũ.
    decodedPathname = decodedPathname
      .replace(/\\/g, '/')
      .replace(/\/{2,}/g, '/');
    try {
      decodedPathname = new URL(decodedPathname, 'http://ohis.invalid')
        .pathname.replace(/\/{2,}/g, '/');
    } catch {
      // Path sau chuẩn hóa vẫn hỏng: giữ nguyên để so exact.
    }
    if (
      decodedPathname === '/api/auth/return-sso-home' ||
      decodedPathname === '/api/auth/return-sso-home/'
    ) {
      const verdict = checkDestructiveGet(req.headers);
      if (!verdict.ok) return csrfForbidden();
    }
    // Vòng 39 S3: GET/HEAD thẳng tới sso-adopt cũng phá trạng
    // thái (mint phiên BFF, hủy phiên cũ khác danh tính) — img
    // same-site/điều hướng cross-site gọi hộ là login CSRF đổi
    // danh tính phiên. Chỉ điều hướng thật same-origin/same-site/
    // none qua; hợp đồng header ở checkSsoAdoptGet (lib/csrf.ts).
    if (
      decodedPathname === '/api/auth/sso-adopt' ||
      decodedPathname === '/api/auth/sso-adopt/'
    ) {
      const verdict = checkSsoAdoptGet(req.headers);
      if (!verdict.ok) return csrfForbidden();
    }
  }
  if (
    pathname === '/login' ||
    pathname === '/api/health' ||
    pathname.startsWith('/api/auth/') ||
    pathname.startsWith('/_next/') ||
    // dot-3388: asset nhận diện/manifest exact-match (xem đầu file) —
    // khách nhận đúng file tĩnh + content-type, không thân /login,
    // không sso-adopt; biến thể slash/case/prefix vẫn fail-closed.
    pathname === '/favicon.ico' ||
    pathname === '/icon.svg' ||
    pathname === '/apple-icon.png' ||
    pathname === '/manifest.webmanifest' ||
    pathname === '/icon-192.png' ||
    pathname === '/icon-512.png' ||
    pathname === '/icon-maskable-512.png'
  ) {
    return secure(
      NextResponse.next({
        request: { headers: requestHeadersWithoutInternal(req) },
      }),
    );
  }
  if (!req.cookies.get(SESSION_COOKIE)?.value) {
    if (pathname.startsWith('/api/')) {
      // Vòng 32 S5: 401 xác thực ở middleware không qua
      // withSessionRefresh nên no-store tường minh như response
      // auth/CSRF khác — cache không giữ/phát lại trạng thái
      // chưa đăng nhập sau khi đã đăng nhập/đổi tài khoản.
      return secure(
        NextResponse.json(
          { ok: false, error: 'Phiên đăng nhập không hợp lệ' },
          { status: 401, headers: { 'Cache-Control': 'no-store' } },
        ),
      );
    }
    // Vòng 39 S3: rewrite sang adopt chỉ cho điều hướng thật —
    // subresource (img/fetch same-site) tới đường trang không
    // được mint phiên BFF trên response phụ; rơi về /login như
    // khách không cookie SSO. Điều hướng cross-site tới trang
    // vẫn nhận phiên như thiết kế SSO (isAdoptNavigation chỉ xét
    // Dest/Mode, không xét Site ở nhánh này).
    if (req.cookies.get(SSO_COOKIE)?.value && isAdoptNavigation(req.headers)) {
      const adopt = new URL('/api/auth/sso-adopt', req.url);
      adopt.searchParams.set('next', pathname + req.nextUrl.search);
      // Rewrite làm mất searchParams đặt trên URL (chứng minh live
      // 2026-12-13 ở dot-91: deep link rơi về `/`) — mang đích theo bằng header
      // request, route adopt đọc làm dự phòng (xem adoptTargetFromRequest).
      const requestHeaders = requestHeadersWithoutInternal(req, [
        'x-adopt-next',
        pathname + req.nextUrl.search,
      ]);
      return secure(
        NextResponse.rewrite(adopt, { request: { headers: requestHeaders } }),
      );
    }
    return secure(
      NextResponse.rewrite(new URL('/login', req.url), {
        request: { headers: requestHeadersWithoutInternal(req) },
      }),
    );
  }
  // Vòng 46 S1: cookie phiên còn đó nhưng record phía máy chủ
  // có thể đã chết (middleware không đọc được store) — ghi đè
  // header đường trang hiện tại để requireOperator nhận lại
  // phiên SSO đúng deep link khi lớp 2 thấy phiên chết mà
  // cookie SSO còn sống (xem lib/require-operator.ts). Ghi đè
  // vô điều kiện, không tin giá trị client tự khai; đường API
  // không đặt header này (guard API tự trả 401), chỉ xóa giá
  // trị giả mạo theo vòng 48 S4 ở đầu file.
  if (pathname.startsWith('/api/')) {
    return secure(
      NextResponse.next({
        request: { headers: requestHeadersWithoutInternal(req) },
      }),
    );
  }
  const requestHeaders = requestHeadersWithoutInternal(req, [
    CURRENT_PATH_HEADER,
    pathname + req.nextUrl.search,
  ]);
  return secure(
    NextResponse.next({ request: { headers: requestHeaders } }),
  );
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
