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
      error: 'Chưa có đường API — chờ thêm API hoặc giữ ở bản .NET',
      detail: 'Đọc của Base HOSP .NET 5233, không có API cho BFF. K10-03: lưới tổ chức bản .NET 0 dòng, chờ quyết BA/PM.',
      unlock: 'Dữ liệu nằm trong DB qua kho dữ liệu của Base HOSP .NET 5233, không có API cho BFF. Cần thêm API hoặc giữ trang này ở bản .NET.',
    },
    { status: 503 },
  );
}
