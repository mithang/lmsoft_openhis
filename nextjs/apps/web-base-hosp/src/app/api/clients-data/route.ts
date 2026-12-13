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
      error: 'Chưa có đường API — chờ thêm endpoint hoặc giữ ở bản .NET (BLOCKED-NO-API)',
      detail: 'ClientsData/GetClientsDataJson đọc repository/domain service trực tiếp của Base HOSP .NET 5233 (từ điển + menu GetMenuListByTopOrg trên Base DB), không có endpoint API cho BFF.',
      unlock: 'Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET.',
    },
    { status: 503 },
  );
}
