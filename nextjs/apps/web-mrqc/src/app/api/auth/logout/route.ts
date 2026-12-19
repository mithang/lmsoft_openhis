import { NextRequest, NextResponse } from 'next/server';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { clearSessionCookieHeader, destroySession, SESSION_COOKIE } from '@/lib/session';

export async function POST(req: NextRequest) {
  // dot-1703: query/body lạ (vd ?dryRun=1 hoặc {dryRun:true}) trước
  // đây bị bỏ qua im lặng rồi vẫn hủy phiên thật; client thật fetch
  // '/api/auth/logout' POST không query, không body. Chặn 400 trước
  // destroySession, phiên giữ nguyên khi request sai dạng.
  const body = await req.text().catch(() => '');
  if (hasInvalidQueryParams(req.nextUrl.searchParams, []) || body.length > 0) {
    return NextResponse.json({ ok: false, error: 'Tham số không hợp lệ' }, { status: 400 });
  }
  destroySession(req.cookies.get(SESSION_COOKIE)?.value);
  const res = NextResponse.json({ ok: true });
  res.headers.set('Set-Cookie', clearSessionCookieHeader());
  return res;
}
