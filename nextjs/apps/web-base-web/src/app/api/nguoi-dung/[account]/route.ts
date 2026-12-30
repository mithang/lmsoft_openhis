import { NextRequest, NextResponse } from 'next/server';
import {
  fetchSysUserPage,
  getUsersOperator,
  usersError,
  usersUnauthorized,
} from '@/lib/users';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { withSessionRefresh } from '@/lib/session';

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
  const mustChange = mustChangeForbidden(req, operator);
  if (mustChange) return mustChange;
  // dot-3353: params Next đã giải mã 1 lần; decodeURIComponent lần 2
  // (sót sau dot-3348 thuoc/hang-muc) làm hỏng tài khoản chứa '%'
  // (URIError ném ngoài try -> 500 không envelope) và biến '%20'
  // thành khoảng trắng -> khớp sai người dùng.
  const account = ((await params).account ?? '').trim();
  if (!account) {
    return NextResponse.json(
      { ok: false, error: 'Thiếu mã tài khoản', kind: 'VALIDATION' },
      // Vòng 33 S4: response sau guard no-store tường minh.
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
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
      (r) => typeof r.account === 'string' && r.account.toLowerCase() === account.toLowerCase(),
    );
    if (!row) {
      return NextResponse.json(
        { ok: false, error: 'Không tìm thấy người dùng', kind: 'NOT_FOUND' },
        { status: 404, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    // Vòng 33 S4: hồ sơ người dùng đã xác thực qua
    // withSessionRefresh — no-store + cookie trượt.
    return withSessionRefresh(
      req,
      NextResponse.json({
        ok: true,
        data: row,
        source: { endpoint: 'api/sysuser/GetSysUserPage' },
        orgFiltered: true,
      }),
    );
  } catch (e) {
    return usersError(e, 'thông tin người dùng');
  }
}
