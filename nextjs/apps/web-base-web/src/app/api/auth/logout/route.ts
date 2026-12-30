import { NextRequest, NextResponse } from 'next/server';
import { clearSessionCookieHeader, destroySession, SESSION_COOKIE } from '@/lib/session';

export async function POST(req: NextRequest) {
  destroySession(req.cookies.get(SESSION_COOKIE)?.value);
  // Vòng 27 S5: response xóa cookie phiên kèm no-store như
  // mọi response auth mang Set-Cookie.
  const res = NextResponse.json(
    { ok: true },
    { headers: { 'Cache-Control': 'no-store' } },
  );
  res.headers.set('Set-Cookie', clearSessionCookieHeader());
  return res;
}
