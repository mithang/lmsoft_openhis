import { NextRequest, NextResponse } from 'next/server';
import { getSession, refreshSessionCookieHeader, SESSION_COOKIE } from '@/lib/session';

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) return NextResponse.json({ ok: false, user: null }, { status: 401 });
  const res = NextResponse.json({ ok: true, user: { userCode: operator.userCode, userName: operator.userName, userId: operator.userId } });
  // dot-1282: getSession đã slide expiry server — đồng bộ Max-Age cookie
  // browser theo cùng mốc (helper trả null nếu session vừa bị destroy,
  // khi đó không Set-Cookie, không hồi sinh phiên).
  const refresh = refreshSessionCookieHeader(req.cookies.get(SESSION_COOKIE)?.value);
  if (refresh) res.headers.set('Set-Cookie', refresh);
  return res;
}
