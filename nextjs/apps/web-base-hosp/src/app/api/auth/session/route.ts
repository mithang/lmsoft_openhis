import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE, withSessionRefresh } from '@/lib/session';

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) return NextResponse.json({ ok: false, user: null }, { status: 401 });
  // dot-2390 (D1): session sống thì refresh Max-Age cookie theo sliding
  // server (throttle 60s) để đang hoạt động không bị logout cứng sau 30
  // phút; 401 ở trên không Set-Cookie.
  return withSessionRefresh(
    req,
    NextResponse.json({
      ok: true,
      user: { userCode: operator.userCode, userName: operator.userName, userId: operator.userId },
    }),
  );
}
