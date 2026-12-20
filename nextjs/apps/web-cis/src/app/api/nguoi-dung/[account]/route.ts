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
  // dot-1652: params đã được Next decode 1 lần — decode lần nữa làm
  // account chứa '%' (vd '100%') ném URIError 500, account chứa
  // '%20' literal bị đổi thành khoảng trắng tra sai người.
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
      // dot-1662: keyword khớp chứa cả tên nên >10 dòng chứa chuỗi
      // tài khoản từng đẩy dòng khớp chính xác ra ngoài trang đầu
      // thành 404 oan; lấy trang lớn như lọc khoa dot-114.
      limit: 1000,
      sort: 'account',
      order: 'asc',
      keyword: account,
    });
    const row = page.rows.find(
      // dot-1607: account phía dòng đệm trim hai phía — dòng ' 000000 '
      // từng 404 dù keyword đã tìm thấy chính dòng đó.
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
