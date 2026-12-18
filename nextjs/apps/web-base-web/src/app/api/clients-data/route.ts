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
      error: 'Chưa có đường API — chờ thêm API hoặc giữ ở hệ thống gốc',
      detail: 'Đọc kho dữ liệu trực tiếp của hệ thống Base Web gốc (từ điển + tổ chức cấp cao nhất), chưa có API cho cổng mới.',
      unlock: 'Cần thêm API (BaseAPI hoặc API riêng) cho dữ liệu dùng chung phía trình duyệt, hoặc giữ các trang dùng nó ở hệ thống gốc.',
    },
    { status: 503 },
  );
}
