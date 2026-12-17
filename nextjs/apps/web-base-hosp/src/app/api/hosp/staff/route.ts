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
      error: 'Chưa có đường API — chờ thêm API hoặc giữ ở hệ thống gốc',
      detail: 'Đọc dịch vụ nghiệp vụ nhân viên của hệ thống Base HOSP gốc, chưa có API cho cổng mới.',
      unlock: 'Dữ liệu nằm trong cơ sở dữ liệu qua dịch vụ nghiệp vụ của hệ thống Base HOSP gốc, chưa có API cho cổng mới. Cần thêm API hoặc giữ trang này ở hệ thống gốc.',
    },
    { status: 503 },
  );
}
