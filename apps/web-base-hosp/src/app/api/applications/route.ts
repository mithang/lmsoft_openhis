import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/applications — ứng dụng hệ thống (Application/GetGridJson).
 * Controller .NET đọc ISysApplicationRepo (bảng SysApplication của Base DB,
 * Base HOSP 5233) — không có endpoint API cho BFF nên luôn trả 503
 * BLOCKED-NO-API với lý do thật.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  return NextResponse.json(
    {
      ok: false,
      kind: 'BLOCKED-NO-API',
      error: 'Chưa có đường API — chờ thêm endpoint hoặc giữ ở bản .NET (BLOCKED-NO-API)',
      detail: 'Application/GetGridJson đọc ISysApplicationRepo của Base HOSP .NET 5233, không có endpoint API cho BFF.',
      unlock: 'Dữ liệu nằm trong DB qua repository của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint hoặc giữ trang này ở bản .NET.',
    },
    { status: 503 },
  );
}
