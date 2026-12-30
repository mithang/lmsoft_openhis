import { NextRequest, NextResponse } from 'next/server';
import { operatorMustChangePassword } from '@/lib/must-change-password';
import { getSession, SESSION_COOKIE, withSessionRefresh } from '@/lib/session';

/**
 * GET /api/auth/session — danh tính phiên BFF hiện tại (lớp kiểm tra
 * phía client). Chỉ trả userCode/userName/userId, không lộ token
 * phiên/SSO; `Cache-Control: no-store` để proxy/trình duyệt không
 * giữ danh tính sau đăng xuất (dot-3352).
 * dot-3395: phiên sống thì refresh Max-Age cookie theo trượt phía
 * server (throttle 60 giây) để đang hoạt động không bị đăng xuất
 * cứng sau 30 phút; 401 không Set-Cookie.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  const headers = { 'Cache-Control': 'no-store' };
  if (!operator) return NextResponse.json({ ok: false, user: null }, { status: 401, headers });
  return withSessionRefresh(
    req,
    NextResponse.json(
      {
        ok: true,
        // Vòng 28 S2: cờ hạn chế must-change ở cả user lẫn
        // top-level (mẫu hosp) để client kiểm tra phiên biết
        // phải đi trang đổi mật khẩu.
        user: {
          userCode: operator.userCode,
          userName: operator.userName,
          userId: operator.userId,
          mustChangePassword: operatorMustChangePassword(operator),
        },
        mustChangePassword: operatorMustChangePassword(operator),
      },
      { headers },
    ),
  );
}
