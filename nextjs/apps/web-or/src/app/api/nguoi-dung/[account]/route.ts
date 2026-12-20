import { NextRequest, NextResponse } from 'next/server';
import {
  fetchSysUserPage,
  getUsersOperator,
  usersError,
  usersUnauthorized,
} from '@/lib/users';

/**
 * GET /api/nguoi-dung/[account] — chi tiết 1 người dùng (chỉ-đọc).
 *
 * Không có endpoint chi tiết user riêng của vendor → gọi GetSysUserPage
 * với keyword=account (probe: keyword account trả đúng 1 dòng), rồi khớp
 * chính xác `account` (không phân biệt hoa/thường). 0 dòng khớp → 404.
 * Chỉ trả profile thật (12 field đã lược mật khẩu); KHÔNG thêm field
 * role/session bịa — không có endpoint role/session thật.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ account: string }> },
) {
  const operator = getUsersOperator(req);
  if (!operator) return usersUnauthorized();
  // dot-1873: params cua Next da duoc framework giai ma mot lan (link
  // UsersClient/UserDetailClient encode mot lan) — giai ma them lan
  // nua lam hong account chua chuoi %XX (a%2Fb thanh a/b, tra sai
  // nguoi) va nem URIError voi % tran (100% -> 500 thay vi 404).
  // Chi trim nhu cu, trang van 400 ben duoi.
  const account = ((await params).account ?? '').trim();
  if (!account) {
    return NextResponse.json(
      { ok: false, error: 'Thiếu mã tài khoản', kind: 'VALIDATION' },
      { status: 400 },
    );
  }
  try {
    const page = await fetchSysUserPage(operator, {
      offset: 0,
      limit: 10,
      sort: 'account',
      order: 'asc',
      keyword: account,
    });
    const row = page.rows.find(
      // dot-1797: account dòng dữ liệu bao khoảng trắng không khớp
      // account param đã trim -> 404 oan dù keyword đã tìm thấy dòng.
      (r) => typeof r.account === 'string' && r.account.trim().toLowerCase() === account.toLowerCase(),
    );
    if (!row) {
      return NextResponse.json(
        { ok: false, error: 'Không tìm thấy người dùng', kind: 'NOT_FOUND' },
        { status: 404 },
      );
    }
    return NextResponse.json({
      ok: true,
      data: row,
      source: { endpoint: 'api/sysuser/GetSysUserPage' },
      orgFiltered: true,
    });
  } catch (e) {
    return usersError(e, 'thông tin người dùng');
  }
}
