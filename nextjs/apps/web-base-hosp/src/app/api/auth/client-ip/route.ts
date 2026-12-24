import { NextRequest, NextResponse } from 'next/server';
import { resolveWebClientIp } from '@/lib/client-ip';

/**
 * GET /api/auth/client-ip — A093 GetWebClientIp (LoginController gốc).
 * Gốc nằm dưới [HandlerLogin] (bỏ qua xác minh đăng nhập) và trả
 * text IP của chính client; middleware đã exempt /api/auth/* nên
 * route này anonymous đúng gốc. Chỉ echo IP của caller (đã validate
 * typed ở client-ip.ts), không dữ liệu phiên, no-store.
 */
export function GET(req: NextRequest) {
  return new NextResponse(resolveWebClientIp(req.headers), {
    status: 200,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
