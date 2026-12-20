import { NextResponse } from 'next/server';

/**
 * Health check (dot-1275, pattern pilot dot-1261): unauthenticated, hằng số.
 * Chỉ trả { ok, app, port } — không lộ version/env/DB, không đọc session.
 * Middleware exempt exact-match pathname === '/api/health'.
 */
export function GET() {
  return NextResponse.json({ ok: true, app: 'web-sett', port: 3521 });
}
