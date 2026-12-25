import { NextResponse } from 'next/server';

/**
 * Health check (dot-1271, pattern pilot dot-1261/dot-1263): unauthenticated, hằng số.
 * Chỉ trả { ok, app, port } — không lộ version/env/DB, không đọc session.
 * Middleware exempt exact-match pathname === '/api/health'.
 *
 * dot-2531 (review78 X-18): đây là LIVENESS thuần (mẫu ASP.NET Core
 * Health Checks/k8s) — chỉ khẳng định process Next.js sống, cố ý KHÔNG
 * chạm HOSP.API/Redis/DB để upstream chết không kéo restart portal và
 * không lộ chi tiết hạ tầng cho caller chưa đăng nhập. Readiness chi
 * tiết (typed, fail-closed, timeout rõ) ở GET /api/connection-status
 * sau guard phiên. no-store để proxy/watchdog không cache trạng thái cũ.
 */
export function GET() {
  return NextResponse.json(
    { ok: true, app: 'web-base-hosp', port: 3533 },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
