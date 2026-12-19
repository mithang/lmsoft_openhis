import { NextRequest, NextResponse } from 'next/server';
import {
  fetchSysUserPage,
  getUsersOperator,
  usersError,
  usersUnauthorized,
} from '@/lib/users';
import { stripPayload } from '@/lib/strip-payload';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';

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
  // dot-1688: route không nhận query — khóa lạ (vd organizeId=...,
  // dryRun=1 ở POST ghi) trước đây bị bỏ qua im lặng, trả/ghi dữ liệu
  // của phiên như đã lọc/chạy thử đúng ý người gọi (dot-1681 mới chặn
  // route có param). Client thật không gửi query; 401 giữ trước 400.
  if (hasInvalidQueryParams(req.nextUrl.searchParams, [])) {
    return NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 });
  }
  // dot-1729: body GET lạ trước đây bị bỏ qua, trả dữ liệu phiên như
  // đã lọc theo body (xem lib/request-body); client thật GET không body.
  if (await hasUnexpectedBody(req)) {
    return NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 });
  }
  const account = decodeURIComponent((await params).account ?? '').trim();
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
      data: stripPayload(row, ['organizeId', 'topOrganizeId']),
      source: { endpoint: 'api/sysuser/GetSysUserPage' },
      orgFiltered: true,
    });
  } catch (e) {
    return usersError(e, 'thông tin người dùng');
  }
}
