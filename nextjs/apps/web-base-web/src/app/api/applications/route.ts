import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/applications — ứng dụng hệ thống (Application/GetGridJson).
 * Controller .NET đọc ISysApplicationRepo (bảng SysApplication của Base Web
 * 5238) — không có endpoint BaseAPI nào cho BFF gọi, nên luôn trả
 * 503 BLOCKED-NO-API. Không nhầm với BaseAPI GetRegAppList (ứng dụng đã đăng
 * ký ở AuthCenter, cần JWT — probe ở /api/connection-status).
 */
export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  return NextResponse.json(
    {
      ok: false,
      kind: 'BLOCKED-NO-API',
      error: 'Chưa có đường API — chờ thêm endpoint hoặc giữ ở bản .NET (BLOCKED-NO-API)',
      detail: 'Application/GetGridJson đọc ISysApplicationRepo của Base Web .NET 5238, không có endpoint API cho BFF.',
      unlock: 'Cần thêm endpoint (BaseAPI hoặc API riêng) cho ứng dụng hệ thống, hoặc giữ trang này ở bản .NET.',
    },
    { status: 503 },
  );
}
