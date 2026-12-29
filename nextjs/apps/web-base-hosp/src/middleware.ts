import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import {
  GUEST_LOGIN_NEXT_HEADER,
  LEGACY_NEXT_HEADER,
  LEGACY_REDIRECT_HEADER,
  LEGACY_REDIRECT_PATH,
  LEGACY_SLASH_TARGET_HEADER,
  UA_LOGIN_TOKEN_HEADER,
  getUaLoginParam,
  isUaAccessTokenShape,
  resolveLegacyLoginAction,
  resolveLegacyRedirect,
  resolveTrailingSlashTarget,
  resolveUaLoginTarget,
} from '@/lib/legacy-route-redirects';
import {
  auditCsrfForbidden,
  auditWriteDenied401,
  checkSameOrigin,
  isMutatingMethod,
} from '@/lib/csrf';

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
 * dot-2855 (r153 X-04): audit thấy rewrite sso-adopt + /login còn
 * thừa hưởng https cùng cơ chế EPROTO; cả 3 rewrite nội bộ nay qua
 * helper internalRewrite ép http + gỡ forwarded-* (mẫu số 3/3).
 * dot-2881 (r157 X-26 audit): middleware cố ý KHÔNG ép
 * must-change ở edge — edge chỉ thấy hiện diện cookie, không đọc
 * được session store/operator nên không biết cờ; bịa cookie cờ
 * riêng thì client tự sửa/xóa được, không phải biên bảo mật.
 * Ép thật ở lớp 2: requireOperator redirect trang về
 * /doi-mat-khau, mustChangeForbidden chặn 403 ở 31 route BFF
 * dữ liệu ngoài /api/base (dot-2878), guard theo action trong
 * dispatch /api/base (dot-2865); exempt /login + /api/auth/* +
 * /api/health + legacy-redirect ở dưới là đường thoát/không dữ
 * liệu, đích legacy tự qua lớp 2 như mọi trang.
 * dot-2997 (r172, residual live r171): next.config đặt
 * skipTrailingSlashRedirect:true nên router không còn sinh 308
 * slash-cuối giữ query (UALogin slash + Access_Token từng lộ
 * token trong Location hop đầu). Middleware tự xử lý slash-cuối:
 * Login/legacy như cũ ở trên; page thường có session qua legacy
 * handler 307 canonical đã cắt access_token (không Location ở
 * middleware, dot-2555); /api/* + /_next/* rewrite nội bộ
 * canonical giữ method/body (POST /api/auth/login/ không vỡ);
 * exempt/session phân loại theo canonical (/api/health/ không
 * 401 oan, /login/?next= giữ next). Asset matcher loại trừ
 * (_next/static, _next/image, favicon.ico) slash-cuối nay 404
 * thay 308 — không token/không nghiệp vụ, ghi residual report.
 * dot-3050 (defect web-check live): asset public dot-3039
 * (/icon.svg, /manifest.webmanifest) chưa vào exempt nên khách
 * bị rewrite về thân /login 200 text/html, /favicon.ico không có
 * file nên 404 cả hai trạng thái. Senior tự approve: exempt
 * exact-match đúng 3 asset public (favicon.ico sinh từ biểu
 * tượng chung Viet HIS dot-3039, không bịa logo bệnh viện);
 * cố ý KHÔNG thêm matcher prefix cho icon/manifest để biến thể
 * slash được canonical hoá như exempt khác và biến thể
 * prefix/case lạ vẫn fail-closed về /login. Không mở trang
 * trong: /gioi-thieu (requireOperator+Shell) và /forbidden
 * (bề mặt 403 sau đăng nhập, dot-2535) khách vẫn rewrite
 * /login/sso-adopt, BFF khách vẫn 401 — khóa dot3050 test.
 * dot-3054 (retest pilot vòng 95, web-check live FAIL): khách
 * GET/HEAD trang trong trước đây nhận 200 thân /login do rewrite
 * (thanh địa chỉ vẫn hiện trang trong, deep link sau đăng nhập
 * mất vì rewrite /login trần không mang next). Nay middleware
 * rewrite nội bộ tới handler legacy-redirect mang đích gốc qua
 * header x-guest-login-next (ghi đè, kèm xóa rỗng header legacy
 * để header giả của khách không lái được handler); handler
 * re-validate đích bằng resolveAdoptTarget (chỉ path nội bộ, cắt
 * access_token) và trả 307 Location TƯƠNG ĐỐI /login?next=<đích>
 * — mẫu dot-2555, không sinh Location ở middleware nên không vỡ
 * cookie host-bound 127.0.0.1 (N-01). Slash-cuối thì đích là
 * canonical đã cắt token. Method ghi tới page giữ rewrite /login
 * fail-closed (307 giữ method sẽ POST vào trang login); có cookie
 * SSO vẫn sso-adopt, BFF khách vẫn 401 — khóa dot3054 test.
 */
/**
 * Rewrite nội bộ duy nhất của middleware (dot-2855, X-04/X-09):
 * cả 3 đích (legacy-redirect dot-2555/2561, sso-adopt, /login) đi
 * qua đây. Ép protocol http vì req.url thừa hưởng https từ
 * X-Forwarded-Proto (reverse-proxy TLS) trong khi standalone nghe
 * plain-HTTP; giữ https thì router coi là external rewrite và proxy
 * TLS vào chính nó -> 500 EPROTO (live r87 ở legacy; adopt/login
 * cùng cơ chế, audit r153). Gỡ forwarded-* khỏi hop nội bộ để hop
 * hai không tự nhận https/host lạ — handler adopt/login/legacy đều
 * không đọc các header này, Secure cookie suy từ env. Host/port
 * vẫn từ req.url do Next dựng (localhost, không tin Host/forwarded
 * client) và đích cố định trong code nên không open-redirect;
 * Location tương đối phía handler giữ scheme/host cookie browser.
 */
function internalRewrite(
  req: NextRequest,
  targetPath: string,
  extraHeaders?: Record<string, string>,
  searchParams?: Record<string, string>,
) {
  const requestHeaders = new Headers(req.headers);
  for (const name of [
    'x-forwarded-proto',
    'x-forwarded-host',
    'x-forwarded-port',
    'forwarded',
  ]) {
    requestHeaders.delete(name);
  }
  for (const [name, value] of Object.entries(extraHeaders ?? {})) {
    requestHeaders.set(name, value);
  }
  const rewriteUrl = new URL(targetPath, req.url);
  rewriteUrl.protocol = 'http:';
  for (const [name, value] of Object.entries(searchParams ?? {})) {
    rewriteUrl.searchParams.set(name, value);
  }
  return NextResponse.rewrite(rewriteUrl, {
    request: { headers: requestHeaders },
  });
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // dot-2997: đích canonical slash-cuối (query đã cắt
  // access_token) + path canonical để phân loại exempt/api/session
  // như dạng không slash; null khi không slash-cuối/root/độc.
  const slashTarget = resolveTrailingSlashTarget(
    pathname,
    req.nextUrl.search,
  );
  const canonicalPath = slashTarget
    ? slashTarget.split('?')[0]
    : pathname;
  const slashHandlerRewrite = () =>
    internalRewrite(req, LEGACY_REDIRECT_PATH, {
      [LEGACY_REDIRECT_HEADER]: pathname,
      [LEGACY_SLASH_TARGET_HEADER]: slashTarget ?? '',
    });
  // dot-2962 (r168 X-34): action Login MVC cũ đáp host Next sau khi
  // xóa HOSP.Web + repoint SSO SiteBaseHospWebHost (tile SSO dựng
  // /Login/UALogin?access_token=…&returnUrl=/Home/Index). Xử lý
  // TRƯỚC bảng legacy/session: UALogin không có mapping page và
  // adopt thường đặt next=<path gốc> làm token lọt next + 404 sau
  // mint. Rewrite nội bộ (không Location ở middleware, dot-2555);
  // header token/đích do middleware ghi đè, client giả cũng chỉ tới
  // được handler auth với token GUID tự trình (đúng bề mặt UALogin
  // gốc) và đích nội bộ đã validate. Chi tiết:
  // docs/ualogin-login-blocker.md.
  const legacyLogin = resolveLegacyLoginAction(pathname);
  if (legacyLogin && legacyLogin !== 'index') {
    const readMethod = req.method === 'GET' || req.method === 'HEAD';
    if (legacyLogin === 'ualogin' && readMethod) {
      // dot-2967: binding MVC khớp khóa query case-insensitive
      // (Access_Token/ReturnUrl vẫn là UALogin gốc); trùng giá trị
      // khác nhau -> '' hỏng tường minh, không chọn bừa.
      const token = getUaLoginParam(req.nextUrl.searchParams, 'access_token');
      const target = resolveUaLoginTarget(
        getUaLoginParam(req.nextUrl.searchParams, 'returnUrl'),
      );
      return internalRewrite(
        req,
        '/api/auth/sso-adopt',
        {
          'x-adopt-next': target,
          // Token sai dạng/thiếu -> header rỗng tường minh: route
          // không rơi xuống cookie SSO (gốc: token hỏng -> trang
          // Login) và không chạm Redis với khóa lạ.
          [UA_LOGIN_TOKEN_HEADER]: isUaAccessTokenShape(token) ? token : '',
        },
        { next: target },
      );
    }
    if (legacyLogin === 'outlogin' && readMethod) {
      return internalRewrite(req, '/api/auth/logout');
    }
    if (legacyLogin === 'returnssohome' && readMethod) {
      return internalRewrite(req, '/api/auth/return-sso-home');
    }
    if (legacyLogin === 'getwebclientip' && readMethod) {
      return internalRewrite(req, '/api/auth/client-ip');
    }
    // GetAuthCode/GetUALoginAddres/CheckLogin + sai method:
    // fail-closed 404/405 ở handler legacy, không adopt/mint.
    return internalRewrite(req, LEGACY_REDIRECT_PATH, {
      [LEGACY_REDIRECT_HEADER]: pathname,
    });
  }
  if (
    pathname === '/login/' &&
    slashTarget &&
    (req.method === 'GET' || req.method === 'HEAD')
  ) {
    // dot-2997: trang Next /login kèm slash — canonical hoá qua
    // handler giữ query (?next=… đã cắt access_token), không rơi
    // nhánh Index legacy ép next=/ như /Login/Index. Method ghi
    // vẫn fail-closed ở nhánh Index dưới (405 handler).
    return slashHandlerRewrite();
  }
  if (legacyLogin === 'index' && pathname !== '/login') {
    // /Login/Index?returnUrl=… (và /Login?returnUrl=…): bảng legacy
    // bỏ query nên đích sau đăng nhập bị mất khi xóa MVC. Có
    // returnUrl thì handler legacy trả /login?next=<đích đã map>;
    // không có thì rơi xuống 307 bảng cũ như trước.
    // dot-2976 (case-variant): Index gốc [HttpGet] nên method ghi
    // tới mọi dạng /Login/Index (kể cả case/id/encoded variant)
    // fail-closed 405 ở handler, không rewrite trang login 200;
    // dạng variant không có trong bảng legacy (id thừa, encoded)
    // vẫn về /login?next=<đích đã map> thay vì adopt-theo-cookie.
    // /login trần là trang Next, exempt như cũ để không vòng lặp.
    const readMethod = req.method === 'GET' || req.method === 'HEAD';
    if (!readMethod) {
      return internalRewrite(req, LEGACY_REDIRECT_PATH, {
        [LEGACY_REDIRECT_HEADER]: pathname,
      });
    }
    const returnUrl = getUaLoginParam(req.nextUrl.searchParams, 'returnUrl');
    if (returnUrl || !resolveLegacyRedirect(pathname, req.method)) {
      return internalRewrite(req, LEGACY_REDIRECT_PATH, {
        [LEGACY_REDIRECT_HEADER]: pathname,
        [LEGACY_NEXT_HEADER]: resolveUaLoginTarget(returnUrl),
      });
    }
  }
  if (resolveLegacyRedirect(pathname, req.method)) {
    // dot-2555: rewrite nội bộ tới handler, KHÔNG sinh Location ở
    // middleware (standalone viết lại host trên wire, r85). Mang
    // pathname gốc (không query) qua header request, ghi đè header
    // client gửi; handler re-resolve từ bảng legacy đã validate.
    return internalRewrite(req, LEGACY_REDIRECT_PATH, {
      [LEGACY_REDIRECT_HEADER]: pathname,
    });
  }
  if (pathname.startsWith('/api/') && isMutatingMethod(req.method)) {
    const verdict = checkSameOrigin(req.headers);
    if (!verdict.ok) {
      // dot-2869 (r155 X-23): để vết audit cho ghi bị chặn nguồn
      // lạ (không echo header/cookie — xem lib/csrf).
      // dot-2899: kèm IP nguồn validate chặt như write_audit 401.
      auditCsrfForbidden(req.method, pathname, verdict.reason, req.headers);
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
  // dot-2997: phân loại theo canonical để slash-variant của route
  // exempt/api giữ đúng bề mặt dạng không slash (/api/health/
  // không 401 oan), trừ handler legacy exact-match ở dưới.
  const isApiPath =
    pathname.startsWith('/api/') ||
    canonicalPath === '/api' ||
    canonicalPath.startsWith('/api/');
  const isExemptPath =
    canonicalPath === '/login' ||
    canonicalPath === '/api/health' ||
    // Handler legacy giữ exempt exact-match dot-2555: biến thể
    // slash /api/legacy-redirect/ không exempt (401 khi không
    // cookie) — không caller hợp lệ nào gọi thẳng dạng slash,
    // middleware luôn rewrite tới canonical.
    pathname === LEGACY_REDIRECT_PATH ||
    canonicalPath.startsWith('/api/auth/') ||
    pathname.startsWith('/api/auth/') ||
    canonicalPath.startsWith('/_next/') ||
    pathname.startsWith('/_next/') ||
    // dot-3050: asset public exact-match (xem đầu file) — khách
    // nhận đúng file tĩnh, không thân /login; canonical để biến
    // thể slash đi slash handler như exempt khác.
    canonicalPath === '/favicon.ico' ||
    canonicalPath === '/icon.svg' ||
    // dot-3115: PNG icon (iOS/PWA/OG không nhận SVG) cũng exempt
    // exact-match như 3 asset dot-3050, không mở prefix.
    canonicalPath === '/icon-192.png' ||
    canonicalPath === '/icon-512.png' ||
    canonicalPath === '/icon-maskable-512.png' ||
    canonicalPath === '/apple-touch-icon.png' ||
    canonicalPath === '/manifest.webmanifest';
  if (isExemptPath) {
    if (slashTarget) {
      // /api/* + /_next/*: rewrite nội bộ canonical giữ
      // method/body/query sạch token, không Location. Page exempt
      // slash (/login//): qua legacy handler 307 canonical.
      if (isApiPath || canonicalPath.startsWith('/_next/')) {
        return internalRewrite(req, slashTarget);
      }
      return slashHandlerRewrite();
    }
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
    if (isApiPath) {
      // dot-2519: có cookie SSO thì để guard lớp 2 của route adopt/401;
      // thiếu cả hai mới 401 ngay tại middleware như cũ.
      // dot-2997: slash-variant rewrite canonical để route khớp,
      // guard lớp 2 vẫn quyết adopt/401 như dạng không slash.
      if (hasSsoCookie) {
        return slashTarget
          ? internalRewrite(req, slashTarget)
          : NextResponse.next();
      }
      // dot-2892 (r158 X-23): ghi bị chặn 401 tại middleware
      // để vết write_audit như CSRF 403 (dot-2869) — trước đây
      // probe ghi không cookie im lặng, audit denied_401 trong
      // base-bff không chạy tới. GET đọc không audit tránh nhiễu.
      if (isMutatingMethod(req.method)) {
        auditWriteDenied401(req.method, pathname, req.headers);
      }
      return NextResponse.json(
        { ok: false, error: 'Phiên đăng nhập không hợp lệ' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    if (hasSsoCookie) {
      // Rewrite làm mất searchParams đặt trên URL (chứng minh live
      // 2026-12-13 ở dot-91: deep link rơi về `/`) — mang đích theo bằng header
      // request, route adopt đọc làm dự phòng (xem adoptTargetFromRequest).
      // dot-2855: qua internalRewrite ép http/gỡ forwarded-* như
      // legacy (trước đây adopt thừa hưởng https -> EPROTO sau proxy TLS).
      // dot-2997: slash-cuối thì đích adopt là canonical đã cắt
      // access_token, không quay lại dạng slash kèm token sau mint.
      const adoptNext = slashTarget ?? pathname + req.nextUrl.search;
      return internalRewrite(
        req,
        '/api/auth/sso-adopt',
        { 'x-adopt-next': adoptNext },
        { next: adoptNext },
      );
    }
    // dot-3054 (pilot vòng 95): khách GET/HEAD trang trong ->
    // handler legacy-redirect trả 307 tương đối /login?next=<đích
    // gốc> (xem đầu file). Đích slash-cuối là canonical sạch token;
    // header legacy xóa rỗng tường minh để header giả của khách
    // không chèn được nhánh legacy của handler.
    if (req.method === 'GET' || req.method === 'HEAD') {
      const guestNext = slashTarget ?? pathname + req.nextUrl.search;
      return internalRewrite(req, LEGACY_REDIRECT_PATH, {
        [GUEST_LOGIN_NEXT_HEADER]: guestNext,
        [LEGACY_REDIRECT_HEADER]: '',
        [LEGACY_NEXT_HEADER]: '',
        [LEGACY_SLASH_TARGET_HEADER]: '',
      });
    }
    // Method ghi tới page: giữ rewrite /login fail-closed như cũ
    // (dot-2855: qua internalRewrite cùng lý do adopt).
    return internalRewrite(req, '/login');
  }
  if (slashTarget) {
    // dot-2997: có session + slash-cuối — /api/* + /_next/*
    // rewrite nội bộ canonical (giữ method/body, CSRF đã kiểm ở
    // trên cho method ghi /api), page thường qua legacy handler
    // 307 canonical sạch token. Page method ghi tới handler
    // GET/HEAD-only trả 405 như POST canonical vào page trước đây.
    if (isApiPath || canonicalPath.startsWith('/_next/')) {
      return internalRewrite(req, slashTarget);
    }
    return slashHandlerRewrite();
  }
  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
