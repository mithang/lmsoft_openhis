import { NextRequest, NextResponse } from 'next/server';
import { CURRENT_PATH_HEADER, SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';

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
 * dot-90 (UALogin MRQC — theo mẫu dot-84 đã chốt và merge ở web-sso, đã
 * áp dụng ở dot-87 CIS / dot-88 PDS / dot-89 Sett; brief vòng này cho phép
 * sửa middleware của riêng web-mrqc): page không session BFF nhưng CÓ
 * cookie SSO .NET -> REWRITE sang /api/auth/sso-adopt?next=<đường gốc>
 * để route adopt validate phiên SSO và mint session BFF. REWRITE (không
 * redirect) để browser giữ nguyên host 127.0.0.1 — cookie SSO host-bound
 * vẫn đi kèm sang route adopt; route adopt trả 302 với Location TƯƠNG ĐỐI
 * nên cũng không vỡ host. Không có cookie SSO -> rewrite /login như cũ.
 *
 * Vòng 35 S1 (residual vòng 34, mẫu web-base-web vòng 46/48): cookie
 * phiên còn đó nhưng record phía máy chủ có thể đã chết (middleware
 * không đọc được store) — ghi đè header đường trang hiện tại để
 * requireOperator nhận lại phiên SSO đúng deep link thay vì về trang
 * chủ. Hai header nội bộ (x-adopt-next, CURRENT_PATH_HEADER) chỉ
 * middleware được đặt: mọi nhánh qua thẳng/rewrite đều xóa giá trị
 * client tự khai trước, rồi chỉ đặt lại giá trị thật ở đúng nhánh
 * cần (trang còn cookie phiên -> đường hiện tại; rewrite adopt ->
 * x-adopt-next), để header giả mạo không tới được handler/trang đích
 * như thể middleware đã đặt. Đường API không đặt đường hiện tại
 * (guard API tự trả 401).
 */
const INTERNAL_REQUEST_HEADERS = ['x-adopt-next', CURRENT_PATH_HEADER] as const;

/**
 * Vòng 75 S1 (residual vòng 74): chốt Cache-Control: no-store ở
 * tầng trang — response nghiệp vụ sau guard (vòng 29) và mọi
 * response /api/auth/** (vòng 74) đã no-store, nhưng HTML điều
 * hướng và payload RSC của trang sau đăng nhập chưa được chốt
 * tường minh, phải trông vào mặc định của framework: trang nào
 * không chạm hàm động hoặc bản dựng đổi mặc định sẽ để cache
 * trình duyệt/trung gian trên máy trạm dùng chung giữ và phát
 * lại nội dung mang danh tính/hồ sơ của người trước sau đăng
 * xuất/đổi tài khoản. Mọi response trang qua middleware (kể cả
 * rewrite về đăng nhập/sso-adopt dưới URL được bảo vệ và chính
 * trang đăng nhập), 401 API middleware tự trả và API còn cookie
 * phiên đều no-store; asset /_next và /api/health giữ nguyên
 * để không phá cache asset băm nội dung. Chỉ đặt header, không
 * đổi trạng thái/rewrite/header nội bộ. Định nghĩa tại chỗ vì
 * middleware edge-safe, không import session.ts (phụ thuộc node).
 */
function withNoStore(res: NextResponse): NextResponse {
  res.headers.set('Cache-Control', 'no-store');
  return res;
}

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
  if (pathname === '/login') {
    return withNoStore(
      NextResponse.next({
        request: { headers: requestHeadersWithoutInternal(req) },
      }),
    );
  }
  if (
    pathname === '/api/health' ||
    pathname.startsWith('/api/auth/') ||
    pathname.startsWith('/_next/') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next({
      request: { headers: requestHeadersWithoutInternal(req) },
    });
  }
  if (!req.cookies.get(SESSION_COOKIE)?.value) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { ok: false, error: 'Phiên đăng nhập không hợp lệ' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    if (req.cookies.get(SSO_COOKIE)?.value) {
      const adopt = new URL('/api/auth/sso-adopt', req.url);
      adopt.searchParams.set('next', pathname + req.nextUrl.search);
      // Rewrite làm mất searchParams đặt trên URL (chứng minh live
      // 2026-12-13: deep link rơi về `/`) — mang đích theo bằng header
      // request, route adopt đọc làm dự phòng (xem adoptTargetFromRequest).
      const requestHeaders = requestHeadersWithoutInternal(req, [
        'x-adopt-next',
        pathname + req.nextUrl.search,
      ]);
      return withNoStore(
        NextResponse.rewrite(adopt, { request: { headers: requestHeaders } }),
      );
    }
    return withNoStore(
      NextResponse.rewrite(new URL('/login', req.url), {
        request: { headers: requestHeadersWithoutInternal(req) },
      }),
    );
  }
  if (pathname.startsWith('/api/')) {
    return withNoStore(
      NextResponse.next({
        request: { headers: requestHeadersWithoutInternal(req) },
      }),
    );
  }
  const requestHeaders = requestHeadersWithoutInternal(req, [
    CURRENT_PATH_HEADER,
    pathname + req.nextUrl.search,
  ]);
  return withNoStore(
    NextResponse.next({ request: { headers: requestHeaders } }),
  );
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
