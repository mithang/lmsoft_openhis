import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  fetchSysUserPage,
  usersError,
  usersOk,
  usersUnauthorized,
} from '@/lib/users';
import { requireApiOperator } from '@/lib/require-operator';
import { normalizedUserOrganizeId } from '@/lib/user-token';
import { stripPayload } from '@/lib/strip-payload';
import { decimalIntParam, isAlignedPageOffset } from '@/lib/int-param';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';

/**
 * GET /api/nguoi-dung — bảng người dùng chỉ-đọc (BaseAPI GetSysUserPage).
 *
 * Query: keyword?, offset?=0, limit?=20 (tối đa 100), sort?=account,
 * order?=asc|desc, departmentCode?. KHÔNG nhận OrganizeId từ client —
 * org luôn lấy từ session server-side (topOrganizeId), xem `lib/users.ts`.
 *
 * Vendor nhận sort/order thật (probe sort=Account asc/desc) nhưng KHÔNG
 * có tham số lọc khoa → khi có departmentCode, BFF lấy 1 trang lớn
 * (limit 1000), lọc departmentCode rồi phân trang lại; trả kèm
 * `departmentFiltered:true`. Demo chỉ 7 user nên chấp nhận được.
 *
 * Giới hạn admin (ghi rõ, không bịa): session BFF không chứa vai trò
 * (BuildLoginStatusOpr BLOCKED-JWT) nên KHÔNG xác định được admin để
 * trả 403 — route chỉ yêu cầu đã login; token gọi upstream là JWT theo
 * chính user đó và org bị khóa theo session. Xem `isAdminOperator`
 * trong `lib/users.ts`.
 */
const QuerySchema = z.object({
  keyword: z.string().trim().max(100).optional(),
  // dot-1676: z.coerce nhận ''/' '=0, '0x10'=16, '1e2'=100 — chỉ
  // thập phân chuẩn như client gửi (offset=0&limit=100), vắng giữ mặc định.
  // dot-1993: default phải là chuỗi ('0'/'20') vì zod đưa giá trị
  // default qua schema chuỗi của decimalIntParam; default số 0/20
  // trước đây làm GET vắng offset/limit (kể cả chỉ departmentCode)
  // 400 thay vì mặc định 0/20 như hợp đồng route.
  offset: decimalIntParam(0).default('0'),
  limit: decimalIntParam(1, 100).default('20'),
  // dot-1659: sort chỉ các khóa USER_SORT_FIELDS (lib/users) + 'Account'
  // client đang gửi; trước đây sort lạ lặng lẽ rơi về account như đã
  // sắp xếp theo trường người gọi chọn (order kề bên đã enum từ trước).
  sort: z.enum(['account', 'Account', 'name', 'gh', 'departmentCode', 'departmentName', 'locked', 'zt']).default('account'),
  order: z.enum(['asc', 'desc']).default('asc'),
  departmentCode: z.string().trim().max(50).optional(),
  // dot-1817: không lọc khoa thì gốc đổi offset/limit thành số
  // trang nguyên (PageIndexOffset) nên offset không phải bội của
  // limit bị làm tròn xuống trang trước, trả sai lát dữ liệu im
  // lặng (offset=15&limit=20 ra trang đầu); offset=2147483647&
  // limit=1 còn tràn int số trang. Client thật offset=(page-1)*
  // pageSize luôn thẳng hàng. Có departmentCode thì BFF tự slice
  // exact (lib/users) nên mọi offset giữ nguyên; sai tổ hợp rơi
  // vào 400 wording cũ dưới đây.
}).refine((q) => Boolean(q.departmentCode) || isAlignedPageOffset(q.offset, q.limit));

export async function GET(req: NextRequest) {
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
  const sp = req.nextUrl.searchParams;
  // dot-1681: khóa query trùng/lạ bị bỏ qua im lặng + rơi mặc định.
  if (hasInvalidQueryParams(sp, ['keyword', 'offset', 'limit', 'sort', 'order', 'departmentCode'])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ', kind: 'VALIDATION' }, { status: 400 }));
  }
  // dot-1729: body GET lạ trước đây bị bỏ qua, trả dữ liệu phiên như
  // đã lọc theo body (xem lib/request-body); client thật GET không body.
  if (await hasUnexpectedBody(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ', kind: 'VALIDATION' }, { status: 400 }));
  }
  const parsed = QuerySchema.safeParse(Object.fromEntries(sp.entries()));
  if (!parsed.success) {
    return withRefresh(NextResponse.json(
      { ok: false, error: 'Tham số truy vấn không hợp lệ', kind: 'VALIDATION' },
      { status: 400 },
    ));
  }
  const q = parsed.data;
  try {
    const page = await fetchSysUserPage(operator, {
      offset: q.offset,
      limit: q.limit,
      sort: q.sort,
      order: q.order,
      keyword: q.keyword || undefined,
      departmentCode: q.departmentCode || undefined,
    });
    // dot-1361: strip credential/kỹ thuật thừa (kể cả biến thể hoa/thường
    // của userPassword/userSecretkey mà toPublicUser chưa phủ); giữ
    // organizeId/topOrganizeId — cột tường minh ở UsersClient/UserDetail.
    return usersOk(stripPayload(page.rows, ['organizeId', 'topOrganizeId']), page.total, {
      departmentFiltered: page.departmentFiltered,
    }, req);
  } catch (e) {
    return usersError(e, 'danh sách người dùng', req);
  }
}
