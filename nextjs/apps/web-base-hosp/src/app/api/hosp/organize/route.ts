import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/hosp/organize — danh sách tổ chức (Organize/GetTreeGridJson).
 * Controller .NET đọc ISysOrganizeRepository trực tiếp (Base HOSP 5233) —
 * không có endpoint API cho BFF nên luôn trả 503 BLOCKED-NO-API.
 * Ghi rõ deferred K10-03: lưới tổ chức bản .NET 0 dòng (chờ quyết BA/PM),
 * không tự sửa logic .NET, không bịa dòng tổ chức.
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
      detail: 'Đọc của hệ thống Base HOSP gốc, chưa có API cho cổng mới. Lưới tổ chức hệ thống gốc 0 dòng, chờ quyết bên nghiệp vụ.',
      unlock: 'Dữ liệu nằm trong cơ sở dữ liệu qua kho dữ liệu của hệ thống Base HOSP gốc, chưa có API cho cổng mới. Cần thêm API hoặc giữ trang này ở hệ thống gốc.',
    },
    { status: 503 },
  );
}
