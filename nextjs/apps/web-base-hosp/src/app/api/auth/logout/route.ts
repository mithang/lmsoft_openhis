import { NextRequest, NextResponse } from 'next/server';
import { clearSessionCookieHeader, destroySessionPersisted, hydrateSession, SESSION_COOKIE } from '@/lib/session';

export async function POST(req: NextRequest) {
  const sessionId = req.cookies.get(SESSION_COOKIE)?.value;
  // dot-2767: hydrate trước để ancestors họ đúng sau restart, rồi
  // destroy + tombstone bền Redis (instance khác không hồi sinh).
  // dot-2732: tombstone id đã trình — adopt đang bay trình đúng id
  // này không mint hồi sinh phiên sau đăng xuất (session.ts).
  await hydrateSession(sessionId);
  const persisted = await destroySessionPersisted(sessionId, { tombstone: true });
  // Redis lỗi: local + cookie vẫn xóa (không giữ credential phía
  // client) nhưng không báo thành công giả — 502 fail-closed, retry
  // hủy họ phía store đã xếp trong destroySessionPersisted.
  const res = persisted
    ? NextResponse.json({ ok: true })
    : NextResponse.json(
        { ok: false, error: 'Đăng xuất chưa hoàn tất phía máy chủ, vui lòng thử lại' },
        { status: 502 },
      );
  // dot-2691: response mang Set-Cookie xóa phiên — no-store như các
  // auth route còn lại (dot-2684).
  res.headers.set('Cache-Control', 'no-store');
  res.headers.set('Set-Cookie', clearSessionCookieHeader());
  return res;
}

/**
 * GET /api/auth/logout — CHỈ cho đường legacy /Login/OutLogin
 * (dot-2962 r168, middleware rewrite; gốc OutLogin [HttpGet] hủy
 * phiên cổng rồi RedirectToAction Login/Index). UI Next vẫn đăng
 * xuất bằng POST ở trên. GET hủy phiên có bề mặt logout-CSRF như
 * gốc/ReturnSSOHome (chỉ phiên BFF cổng này, phiên SSO không bị
 * chạm nên adopt lại được) — residual ghi docs/
 * ualogin-login-blocker.md, không mở thêm dữ liệu. Redis lỗi vẫn
 * xóa cookie + về /login như ReturnSSOHome (không giữ người dùng ở
 * cổng), retry hủy họ đã xếp trong destroySessionPersisted.
 */
export async function GET(req: NextRequest) {
  const sessionId = req.cookies.get(SESSION_COOKIE)?.value;
  await hydrateSession(sessionId);
  await destroySessionPersisted(sessionId, { tombstone: true });
  return new NextResponse(null, {
    status: 302,
    headers: {
      Location: '/login',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'Set-Cookie': clearSessionCookieHeader(),
    },
  });
}
