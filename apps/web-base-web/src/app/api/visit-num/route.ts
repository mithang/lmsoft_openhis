import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/visit-num — số lượng người khám 12 tháng (Home/GetVisitNum).
 * Action .NET đọc ICommonDmnService.GetVisitNum (Base Web 5238, theo vai trò:
 * root → null, admin → toàn top org, user thường → org của mình) — không có
 * endpoint BaseAPI nào cho BFF gọi, nên luôn trả 503 BLOCKED-NO-API.
 * KHÔNG bịa số liệu, KHÔNG vẽ biểu đồ giả ở trang chủ.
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
      detail: 'Home/GetVisitNum đọc ICommonDmnService.GetVisitNum của Base Web .NET 5238, không có endpoint API cho BFF.',
      unlock: 'Cần thêm endpoint (BaseAPI hoặc API riêng) cho số lượng người khám, hoặc giữ biểu đồ này ở bản .NET.',
    },
    { status: 503 },
  );
}
