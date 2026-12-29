import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/auth/session — danh tính phiên BFF hiện tại (lớp kiểm tra
 * phía client). Chỉ trả userCode/userName/userId, không lộ token
 * phiên/SSO; `Cache-Control: no-store` để proxy/trình duyệt không
 * giữ danh tính sau đăng xuất (dot-3352).
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  const headers = { 'Cache-Control': 'no-store' };
  if (!operator) return NextResponse.json({ ok: false, user: null }, { status: 401, headers });
  return NextResponse.json(
    { ok: true, user: { userCode: operator.userCode, userName: operator.userName, userId: operator.userId } },
    { headers },
  );
}
