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
 * dot-89 (UALogin cho portal Sett — brief vòng này cho phép sửa middleware
 * của riêng web-sett, khác lệnh cấm chung §10.6; theo mẫu dot-84 web-sso):
 * page không session BFF nhưng CÓ cookie SSO .NET -> REWRITE sang
 * /api/auth/sso-adopt?next=<đường gốc> để route adopt validate phiên SSO
 * và mint session BFF. REWRITE (không redirect) để browser giữ nguyên host
 * 127.0.0.1 — cookie SSO host-bound vẫn đi kèm sang route adopt; route
 * adopt trả 302 với Location TƯƠNG ĐỐI nên cũng không vỡ host. Không có
 * cookie SSO -> rewrite /login như cũ. Passthrough PWA (/sw.js,
 * /manifest.webmanifest, /offline) giữ nguyên ở đầu — không đi qua adopt.
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (
    pathname === '/login' ||
    pathname === '/api/health' ||
    pathname === '/sw.js' ||
    pathname === '/manifest.webmanifest' ||
    pathname === '/offline' ||
    pathname.startsWith('/api/auth/') ||
    pathname.startsWith('/_next/') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next();
  }
  // dot-1651: cookie toàn khoảng trắng không phải session — trước đây nó
  // chặn cả nhánh adopt SSO (rewrite /login thay vì nhận phiên thật).
  if (!req.cookies.get(SESSION_COOKIE)?.value?.trim()) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
    }
    if (req.cookies.get(SSO_COOKIE)?.value?.trim()) {
      const adopt = new URL('/api/auth/sso-adopt', req.url);
      adopt.searchParams.set('next', pathname + req.nextUrl.search);
      // Rewrite làm mất searchParams đặt trên URL (chứng minh live
      // 2026-12-13: deep link rơi về `/`) — mang đích theo bằng header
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
