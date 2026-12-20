import { NextResponse } from 'next/server';

/**
 * Health check (dot-1271, pattern pilot dot-1261/dot-1263): unauthenticated, hằng số.
 * Chỉ trả { ok, app, port } — không lộ version/env/DB, không đọc session.
 * Middleware exempt exact-match pathname === '/api/health'.
 */
export function GET() {
  return NextResponse.json({ ok: true, app: 'web-base-hosp', port: 3533 });
}
