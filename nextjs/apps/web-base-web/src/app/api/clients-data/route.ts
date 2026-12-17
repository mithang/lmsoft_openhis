import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/clients-data — dữ liệu dùng chung client
 * (ClientsData/GetClientsDataJson — action DUY NHẤT của ClientsDataController
 * Base Web; Base Web KHÔNG có GetAsyncClientsDataJson như SSO).
 * Action .NET đọc trực tiếp repository của Base Web 5238
 * (ISysItemsRepository / ISysItemsDetailRepository / ISysModuleDmnService /
 * ISysOrganizeRepository / ISysDepartmentRepository — từ điển + top org) —
 * không có endpoint BaseAPI nào cho BFF gọi, nên luôn trả
 * 503 BLOCKED-NO-API với lý do thật.
 */
export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  return NextResponse.json(
    {
      ok: false,
      kind: 'BLOCKED-NO-API',
      error: 'Chưa có đường API — chờ thêm API hoặc giữ ở bản .NET',
      detail: 'Đọc kho dữ liệu trực tiếp của Base Web .NET 5238 (từ điển + top org), không có API cho BFF.',
      unlock: 'Cần thêm API (BaseAPI hoặc API riêng) cho dữ liệu dùng chung client, hoặc giữ các trang dùng nó ở bản .NET.',
    },
    { status: 503 },
  );
}
