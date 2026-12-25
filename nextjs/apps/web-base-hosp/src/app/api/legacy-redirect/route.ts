import { NextRequest, NextResponse } from 'next/server';
import {
  LEGACY_REDIRECT_HEADER,
  resolveLegacyRedirect,
} from '@/lib/legacy-route-redirects';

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
 * An toàn: đích CHỈ từ bảng legacy-route-redirects đã validate,
 * re-resolve từ pathname gốc ở header x-legacy-path (middleware ghi
 * đè header client). Không nhận query dest/next tự do, không đọc
 * Host/forwarded/config — gọi thẳng handler kèm header giả cũng chỉ
 * tới được đích trong bảng; ngoài bảng/thiếu header -> 404, không
 * Location. Chỉ GET/HEAD (method khác Next trả 405; CSRF middleware
 * vẫn chặn method ghi cross-origin trước exempt). Không session:
 * redirect legacy chạy trước session như dot-2537, đích tự guard.
 */
function legacyRedirect(req: NextRequest): NextResponse {
  const legacyPath = req.headers.get(LEGACY_REDIRECT_HEADER);
  const destination = legacyPath
    ? resolveLegacyRedirect(legacyPath, req.method)
    : null;
  if (!destination) {
    return NextResponse.json(
      { ok: false, error: 'Không tìm thấy trang' },
      { status: 404, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  return new NextResponse(null, {
    status: 307,
    headers: { Location: destination, 'Cache-Control': 'no-store' },
  });
}

export function GET(req: NextRequest): NextResponse {
  return legacyRedirect(req);
}

export function HEAD(req: NextRequest): NextResponse {
  return legacyRedirect(req);
}
