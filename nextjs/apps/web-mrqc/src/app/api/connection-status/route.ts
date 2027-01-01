import { NextRequest, NextResponse } from 'next/server';
import { getDepartList, getMenuList, getOrgList, getSysUserPage, getRegAppList } from '@/lib/baseapi';
import { requireApiOperator } from '@/lib/require-operator';
import { normalizedUserOrganizeId } from '@/lib/user-token';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';

/**
 * GET /api/connection-status — probe LIVE từng endpoint cần JWT của BaseAPI.
 * Không bịa trạng thái: mỗi endpoint gọi thật và trả `reachable: true/false`.
 * Khi probe lỗi, `detail` chỉ là thông điệp tiếng Việt generic — không trả
 * lỗi upstream thô (IP/cổng/token/message nội bộ) ra client (dot-532,
 * carry dot-513/dot-529). Dashboard và các trang shell dùng kết quả này để
 * hiển thị trạng thái chặn đúng sự thật.
 */
const UPSTREAM_ERROR_DETAIL = 'Chưa kết nối được, vui lòng thử lại sau';
// dot-2003: 4 probe dưới đây không còn nằm trong catalog chặn (lib/blocked
// đã prune menu/orgs/departments/users) nhưng contract response giữ nguyên:
// unlock vẫn là câu dot-1457 cho 4 mục, '' cho reg-apps.
const PROBE_UNLOCK =
  'Đã kết nối bằng quyền truy cập của hệ thống; nếu vẫn lỗi, kiểm tra hệ thống xác thực.';

export async function GET(req: NextRequest) {
  const guard = requireApiOperator(req);
  if (!guard) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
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
  const probes = await Promise.allSettled([
    getOrgList(operator),
    getDepartList(operator),
    getSysUserPage(1, 1, undefined, operator),
    getMenuList(operator),
    getRegAppList(operator),
  ]);
  const defs = [
    { id: 'orgs', name: 'Tổ chức', endpoint: 'Dữ liệu thật qua API', unlock: PROBE_UNLOCK },
    { id: 'departments', name: 'Khoa / Phòng', endpoint: 'Dữ liệu thật qua API', unlock: PROBE_UNLOCK },
    { id: 'users', name: 'Người dùng', endpoint: 'Dữ liệu thật qua API', unlock: PROBE_UNLOCK },
    { id: 'menu', name: 'Menu theo vai trò', endpoint: 'Dữ liệu thật qua API', unlock: PROBE_UNLOCK },
    { id: 'reg-apps', name: 'Ứng dụng đã đăng ký', endpoint: 'Dữ liệu thật qua API', unlock: '' },
  ];
  const results = defs.map((d, i) => {
    const r = probes[i];
    if (r?.status === 'fulfilled') {
      const value = r.value as unknown[];
      const count = Array.isArray(value) ? value.length : undefined;
      return { id: d.id, name: d.name, endpoint: d.endpoint, reachable: true, blocked: false, detail: count !== undefined ? `${count} mục` : 'Kết nối được', unlock: d.unlock };
    }
    return { id: d.id, name: d.name, endpoint: d.endpoint, reachable: false, blocked: true, detail: UPSTREAM_ERROR_DETAIL, unlock: d.unlock };
  });
  return withRefresh(NextResponse.json({ ok: true, data: results }));
}
