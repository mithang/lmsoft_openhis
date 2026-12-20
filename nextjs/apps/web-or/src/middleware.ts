import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';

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
 * dot-91 (UALogin OR — theo mẫu dot-84 đã chốt và merge ở web-sso, đã
 * áp dụng ở dot-87 CIS / dot-88 PDS / dot-89 Sett / dot-90 MRQC; brief
 * vòng này cho phép sửa middleware của riêng web-or): page không session
 * BFF nhưng CÓ cookie SSO .NET -> REWRITE sang /api/auth/sso-adopt để
 * route adopt validate phiên SSO và mint session BFF. Đích deep link
 * được truyền qua request header `x-adopt-next` (không qua `?next=`
 * trên URL rewrite, không qua 302 thủ công):
 * - THỬ 1 (mẫu dot-84/90): rewrite `/api/auth/sso-adopt?next=<đích>` —
 *   THẤT BẠI live dot-91: route handler đọc `req.nextUrl` là URL GỐC
 *   (pre-rewrite) nên `?next=` do rewrite gắn thêm bị mất, adopt luôn
 *   302 về `/` (deep link mất; bằng chứng: `curl /lich-mo` -> 302 `/`,
 *   còn `/lich-mo?next=/phong-mo` -> 302 `/phong-mo`).
 * - THỬ 2: 302 thủ công với Location TƯƠNG ĐỐI — THẤT BẠI live dot-91:
 *   pipeline middleware của Next 15.5.4 `new URL(Location)` không base
 *   -> 500 `ERR_INVALID_URL` (`/api/auth/sso-adopt?next=%2Flich-mo`).
 *   (Không dùng NextResponse.redirect — N-01: nó sinh Location tuyệt
 *   đối host `localhost` làm mất cookie host-bound 127.0.0.1.)
 * - THỬ 3 (hiện tại): rewrite + header `x-adopt-next`; route adopt đọc
 *   header trước, `?next=` làm fallback cho gọi trực tiếp. REWRITE giữ
 *   nguyên host 127.0.0.1 nên cookie SSO host-bound còn nguyên.
 * Không có cookie SSO -> rewrite /login. dot-1923: rewrite này trước
 * đây không mang đích nên đăng nhập bằng form xong LoginForm rơi về
 * `/`, mất deep link (chỉ đường adopt có cookie SSO mới giữ đích).
 * Nay gắn header nội bộ `x-login-next` = pathname + search như
 * `x-adopt-next`; trang /login đọc header trước, `?next=` chỉ là
 * fallback khi vào thẳng /login?next=... Header `x-login-next` từ
 * client bị xóa/ghi đè ở mọi nhánh dưới đây nên chỉ giá trị do
 * middleware gắn mới tới được trang login/requireOperator; đích vẫn
 * qua resolveSafeNextPath (đích xấu/đệm khoảng trắng -> `/`).
 * dot-1957: `x-adopt-next` cũng là header nội bộ như vậy nhưng trước
 * đây không bị xóa — gọi thẳng /api/auth/sso-adopt?next=/lich-mo kèm
 * header giả x-adopt-next=/phong-mo thì header thắng query, trái
 * luật "?next= là fallback cho gọi trực tiếp" và lệch x-login-next.
 * Xóa cả hai trước khi quyết nhánh; chỉ giá trị middleware gắn ở
 * nhánh adopt (set sau delete) mới tới được route adopt.
 * Có cookie session nhưng phiên hết hạn ở lớp 2: middleware gắn sẵn
 * `x-login-next` cho page để requireOperator redirect
 * /login?next=<đích> thay vì /login trần mất deep link.
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const target = pathname + req.nextUrl.search;
  // dot-1923: `x-login-next` là header nội bộ do middleware gắn —
  // xóa giá trị client tự gửi trước khi quyết định nhánh, để vào
  // thẳng /login?next=... không bị header giả che mất query thật.
  // dot-1957: xóa cả `x-adopt-next` client tự gửi (bản sao sót của
  // x-login-next) — gọi thẳng sso-adopt thì ?next= quyết định như
  // đã ghi, header nội bộ chỉ do nhánh adopt bên dưới gắn.
  const requestHeaders = new Headers(req.headers);
  requestHeaders.delete('x-login-next');
  requestHeaders.delete('x-adopt-next');
  if (
    pathname === '/login' ||
    pathname === '/api/health' ||
    pathname.startsWith('/api/auth/') ||
    pathname.startsWith('/_next/') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next({ request: { headers: requestHeaders } });
  }
  // dot-1859: cookie toàn khoảng trắng truthy chặn adopt/login (page
  // rơi xuống requireOperator redirect /login mất deep link, API vẫn
  // 401 ở lớp 2) — coi như vắng cookie, khớp getSession/validateSsoToken.
  if (!req.cookies.get(SESSION_COOKIE)?.value?.trim()) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
    }
    if (req.cookies.get(SSO_COOKIE)?.value?.trim()) {
      const adopt = new URL('/api/auth/sso-adopt', req.url);
      requestHeaders.set('x-adopt-next', target);
      return NextResponse.rewrite(adopt, {
        request: { headers: requestHeaders },
      });
    }
    // dot-1923: mang deep link sang form login qua header nội bộ
    // (rewrite `?next=` bị mất như đã verify ở đường adopt dot-91).
    requestHeaders.set('x-login-next', target);
    return NextResponse.rewrite(new URL('/login', req.url), {
      request: { headers: requestHeaders },
    });
  }
  // dot-1923: cookie session có mặt nhưng có thể đã hết hạn ở lớp 2
  // (requireOperator) — gắn đích cho page (API tự trả 401, không cần)
  // để redirect đăng nhập lại giữ deep link.
  if (!pathname.startsWith('/api/')) {
    requestHeaders.set('x-login-next', target);
  }
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
