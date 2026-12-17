import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/clients-data — dữ liệu dùng chung client
 * (ClientsData/GetClientsDataJson — action DUY NHẤT của ClientsDataController
 * Base HOSP; gồm từ điển + menu theo vai trò).
 * Action .NET đọc trực tiếp repository/domain service của Base HOSP 5233
 * (ISysItemsRepository / ISysItemsDetailRepository + SysModuleDmnService.
 * GetMenuListByTopOrg trên Base DB) — không có endpoint API cho BFF nên
 * luôn trả 503 BLOCKED-NO-API với lý do thật. Không trả dữ liệu giả.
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
      detail: 'Đọc kho dữ liệu/dịch vụ nghiệp vụ trực tiếp của hệ thống Base HOSP gốc, chưa có API cho cổng mới.',
      unlock: 'Dữ liệu nằm trong cơ sở dữ liệu qua kho dữ liệu/dịch vụ nghiệp vụ của hệ thống Base HOSP gốc, chưa có API cho cổng mới. Cần thêm API (BaseAPI hoặc API gốc) hoặc giữ trang này ở hệ thống gốc.',
    },
    { status: 503 },
  );
}
