import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSysUserPage } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';

/**
 * GET /api/quan-tri/nguoi-dung?page=&rows=&keyword= — lưới người dùng
 * (dot-63 #85, mục 6: `GetSysUserPage`, phân trang server).
 * Demo: total=6 user, mặc định 5/trang. 401 khi chưa login.
 * Caveat: action SSO gốc dùng `GetSatffVOListByOrgorKeyvalue` (không có
 * endpoint BaseAPI) — route này map từ `GetSysUserPage`, shape khác, field
 * đã lọc an toàn (không userPassword/userSecretkey).
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const params = req.nextUrl.searchParams;
  const page = Math.max(1, Number(params.get('page') ?? '1') || 1);
  const rows = Math.min(50, Math.max(1, Number(params.get('rows') ?? '5') || 5));
  const keyword = params.get('keyword') ?? '';
  try {
    const res = await getSysUserPage(operator, page, rows, keyword);
    return NextResponse.json({
      ok: true,
      data: res.rows,
      total: res.total,
      page,
      rows,
      totalPages: Math.max(1, Math.ceil(res.total / rows)),
      keyword,
    });
  } catch (e) {
    const detail = friendlyErrorMessage(e, 'Lỗi máy chủ');
    return NextResponse.json({ ok: false, error: 'Không tải được danh sách người dùng', detail }, { status: 502 });
  }
}
