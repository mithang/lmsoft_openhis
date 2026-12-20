import { NextResponse } from 'next/server';

/**
 * Health check (dot-1210 spec, pilot dot-1261, áp dot-1264): unauthenticated, hằng số.
 * Chỉ trả { ok, app, port } — không lộ version/env/DB, không đọc session.
 * Middleware exempt exact-match pathname === '/api/health'.
 */
export function GET() {
  return NextResponse.json({ ok: true, app: 'web-herp', port: 3536 });
}
