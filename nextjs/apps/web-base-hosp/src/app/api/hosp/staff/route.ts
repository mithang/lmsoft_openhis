import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/hosp/staff — danh sách nhân viên (Staff/GetGridJson).
 * Controller .NET đọc domain service nhân viên trực tiếp (Base HOSP 5233) —
 * không có endpoint API cho BFF nên luôn trả 503 BLOCKED-NO-API.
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
      detail: 'Staff/GetGridJson đọc domain service nhân viên của Base HOSP .NET 5233, không có endpoint API cho BFF.',
      unlock: 'Dữ liệu nằm trong DB qua domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint hoặc giữ trang này ở bản .NET.',
    },
    { status: 503 },
  );
}
