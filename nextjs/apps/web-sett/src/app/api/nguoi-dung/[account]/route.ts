import { NextRequest, NextResponse } from 'next/server';
import {
  DEPT_FILTER_FETCH_LIMIT,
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
  // dot-1633: Next đã decode params 1 lần — decode lần nữa crash
  // URIError với account chứa '%' thật (vd '100%') và biến account
  // 'a%20b' thành 'a b' tra sai người. Dùng nguyên param, chỉ trim.
  const account = ((await params).account ?? '').trim();
  if (!account) {
    return NextResponse.json(
      { ok: false, error: 'Thiếu mã tài khoản', kind: 'VALIDATION' },
      { status: 400 },
    );
  }
  try {
    // dot-1637: keyword gốc khớp Contains(Account) HOẶC Contains(Name)
    // (SysUserDmnService) — limit 10 làm account thật rơi khỏi trang
    // đầu khi >10 dòng chứa chuỗi (tên chứa account) -> 404 giả. Lấy
    // cùng trần 1000 như lọc khoa ở fetchSysUserPage rồi khớp chính xác.
    const page = await fetchSysUserPage(operator, {
      offset: 0,
      limit: DEPT_FILTER_FETCH_LIMIT,
      sort: 'account',
      order: 'asc',
      keyword: account,
    });
    const row = page.rows.find(
      (r) => typeof r.account === 'string' && r.account.toLowerCase() === account.toLowerCase(),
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
