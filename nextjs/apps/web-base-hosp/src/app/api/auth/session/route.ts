import { NextRequest, NextResponse } from 'next/server';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';

export async function GET(req: NextRequest) {
  // dot-2416: session BFF hết hạn (idle >30 phút/restart) nhưng cookie
  // SSO còn sống -> tự adopt lại từ Redis và cấp cookie BFF mới, thay vì
  // 401 văng người dùng dù SSO chưa hết hạn. SSO chết/thiếu -> 401 như cũ.
  // dot-2390 (D1): session sống thì refresh Max-Age cookie theo sliding
  // server (throttle 60s) để đang hoạt động không bị logout cứng sau 30
  // phút; 401 ở dưới không Set-Cookie.
  const resolution = await getOrAdoptSession(req);
  if (!resolution) return NextResponse.json({ ok: false, user: null }, { status: 401 });
  const { operator } = resolution;
  return applySessionCookie(
    req,
    resolution,
    NextResponse.json({
      ok: true,
      user: { userCode: operator.userCode, userName: operator.userName, userId: operator.userId },
    }),
  );
}
