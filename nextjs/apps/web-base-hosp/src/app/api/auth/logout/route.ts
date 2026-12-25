import { NextRequest, NextResponse } from 'next/server';
import { clearSessionCookieHeader, destroySession, SESSION_COOKIE } from '@/lib/session';

export async function POST(req: NextRequest) {
  // dot-2732: tombstone id đã trình — adopt đang bay trình đúng id
  // này không mint hồi sinh phiên sau đăng xuất (session.ts).
  destroySession(req.cookies.get(SESSION_COOKIE)?.value, { tombstone: true });
  const res = NextResponse.json({ ok: true });
  // dot-2691: response mang Set-Cookie xóa phiên — no-store như các
  // auth route còn lại (dot-2684).
  res.headers.set('Cache-Control', 'no-store');
  res.headers.set('Set-Cookie', clearSessionCookieHeader());
  return res;
}
