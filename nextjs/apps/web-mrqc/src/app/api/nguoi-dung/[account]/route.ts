import { NextRequest, NextResponse } from 'next/server';
import {
  fetchSysUserPage,
  findUserByAccount,
  usersError,
  usersUnauthorized,
} from '@/lib/users';
import { requireApiOperator } from '@/lib/require-operator';
import { normalizedUserOrganizeId } from '@/lib/user-token';
import { stripPayload } from '@/lib/strip-payload';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';
import { decodeAccountParam } from '@/lib/account-param';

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
  const guard = requireApiOperator(req);
  if (!guard) return usersUnauthorized();
  const { operator, withRefresh } = guard;
  // Vòng 63 S1 (residual vòng 62): tổ chức phiên chuẩn hóa
  // như menu/qc route vòng 61/62 — topOrganizeId thật thắng,
  // trắng/vô hình/bẩn lùi organizeId sạch; cả hai thiếu ->
  // 401 fail-closed trước 400/upstream, không gia hạn cookie,
  // không đọc dữ liệu dưới tổ chức demo.
  const organizeId = normalizedUserOrganizeId(operator);
  if (!organizeId) {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập thiếu mã tổ chức, vui lòng đăng nhập lại', kind: 'AUTH' },
      { status: 401 },
    );
  }
  // dot-1688: route không nhận query — khóa lạ (vd organizeId=...,
  // dryRun=1 ở POST ghi) trước đây bị bỏ qua im lặng, trả/ghi dữ liệu
  // của phiên như đã lọc/chạy thử đúng ý người gọi (dot-1681 mới chặn
  // route có param). Client thật không gửi query; 401 giữ trước 400.
  if (hasInvalidQueryParams(req.nextUrl.searchParams, [])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1729: body GET lạ trước đây bị bỏ qua, trả dữ liệu phiên như
  // đã lọc theo body (xem lib/request-body); client thật GET không body.
  if (await hasUnexpectedBody(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1799: '%' trần trong segment ném URIError thành 500 thay vì
  // 400/404 — decodeAccountParam giữ nguyên segment thô khi lỗi.
  const account = decodeAccountParam((await params).account ?? '').trim();
  if (!account) {
    return withRefresh(NextResponse.json(
      { ok: false, error: 'Thiếu mã tài khoản', kind: 'VALIDATION' },
      { status: 400 },
    ));
  }
  try {
    // dot-1799: trước đây chỉ lấy 10 dòng đầu của keyword=account rồi
    // khớp exact — keyword là tìm chứa (account/tên/gh) nên tài khoản
    // thật vẫn 404 giả khi hơn 10 dòng chứa chuỗi đó sắp xếp trước nó
    // (vd account ngắn "a" đứng sau mọi mã chứa "a" bắt đầu bằng số).
    // Nay quét từng trang 100 tới khi khớp exact hoặc hết total, trần
    // quét 1000 dòng (cùng tiền lệ DEPT_FILTER_FETCH_LIMIT lọc khoa);
    // trường hợp thường khớp ngay trang đầu như cũ, 404/502 giữ nguyên.
    let row: Awaited<ReturnType<typeof fetchSysUserPage>>['rows'][number] | undefined;
    let scanned = 0;
    while (!row && scanned < 1000) {
      const page = await fetchSysUserPage(operator, {
        offset: scanned,
        limit: 100,
        sort: 'account',
        order: 'asc',
        keyword: account,
      });
      // dot-1940: account dòng đệm char ('000000   ', optStr nguyên
      // văn) trước đây trượt so exact với segment đã trim ở trên nên
      // chi tiết của chính dòng trong danh sách 404 giả — khớp trim
      // hai phía qua findUserByAccount (hoa/thường giữ như cũ).
      row = findUserByAccount(page.rows, account);
      scanned += page.rows.length;
      if (page.rows.length === 0 || scanned >= page.total) break;
    }
    if (!row) {
      return withRefresh(NextResponse.json(
        { ok: false, error: 'Không tìm thấy người dùng', kind: 'NOT_FOUND' },
        { status: 404 },
      ));
    }
    return withRefresh(NextResponse.json({
      ok: true,
      data: stripPayload(row, ['organizeId', 'topOrganizeId']),
      source: { endpoint: 'api/sysuser/GetSysUserPage' },
      orgFiltered: true,
    }));
  } catch (e) {
    return usersError(e, 'thông tin người dùng', req);
  }
}
