import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/clients-data — dữ liệu dùng chung client
 * (ClientsData/GetClientsDataJson + GetAsyncClientsDataJson).
 * Cả hai action .NET đều đọc trực tiếp domain service của SSO Web 5208
 * (nhóm lớn, nhân sự theo nhiệm vụ, mã lỗi, khoa, khu bệnh, từ điển...) —
 * không có endpoint BaseAPI nào cho BFF gọi thẳng, nên luôn trả
 * 503 BLOCKED-NO-API với lý do thật. Một phần dữ liệu có endpoint BaseAPI
 * tương ứng (GetsysDepartList, GetSysFailedCodeMessageMapList...) nhưng các
 * endpoint đó đều cần JWT (xem /api/connection-status).
 * Không trả mảng năm/tháng giả làm dữ liệu: năm/tháng chỉ là hằng số lịch,
 * không phải dữ liệu nghiệp vụ, và không thay thế được các danh sách trên.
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
      detail: 'Đọc dịch vụ nghiệp vụ của hệ thống SSO Web gốc, chưa có API cho cổng mới.',
      unlock: 'Cần thêm API (BaseAPI hoặc API riêng) cho dữ liệu dùng chung phía trình duyệt, hoặc giữ các trang dùng nó ở hệ thống gốc.',
    },
    { status: 503 },
  );
}
