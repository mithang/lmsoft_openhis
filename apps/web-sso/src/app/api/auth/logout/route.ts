import { NextRequest, NextResponse } from 'next/server';
import { clearSessionCookieHeader, destroySession, SESSION_COOKIE } from '@/lib/session';

export async function POST(req: NextRequest) {
  destroySession(req.cookies.get(SESSION_COOKIE)?.value);
  const res = NextResponse.json({ ok: true });
  res.headers.set('Set-Cookie', clearSessionCookieHeader());
  return res;
}
