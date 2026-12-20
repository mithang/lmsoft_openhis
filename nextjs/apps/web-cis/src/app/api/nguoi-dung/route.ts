import { NextRequest, NextResponse } from 'next/server';
import { cleanQueryParam, conflictingQueryParams, parseDecimalIntParam } from '@/lib/text-normalize';
import { z } from 'zod';
import {
  fetchSysUserPage,
  getUsersOperator,
  usersError,
  usersOk,
  usersUnauthorized,
} from '@/lib/users';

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
  offset: z.union([z.string(), z.number()]).transform((v) => parseDecimalIntParam(v)).pipe(z.number().int().min(0)).default(0),
  limit: z.union([z.string(), z.number()]).transform((v) => parseDecimalIntParam(v)).pipe(z.number().int().min(1).max(100)).default(20),
  sort: z.string().trim().default('account'),
  // dot-1756: order 'ASC'/'Desc' đệm-hoa từng 400 dù buildSysUserPageBody
  // đã chuẩn hoá thường; sort đệm đã trim ở trên.
  order: z.string().trim().toLowerCase().pipe(z.enum(['asc', 'desc'])).default('asc'),
  departmentCode: z.string().trim().max(50).optional(),
});

export async function GET(req: NextRequest) {
  const operator = getUsersOperator(req);
  if (!operator) return usersUnauthorized();
  // dot-1690: param lặp mâu thuẫn (?limit=5&limit=100) từng lấy
  // giá trị cuối im lặng qua Object.fromEntries, ngược sp.get()
  // lấy giá trị đầu ở route khác — 400 tường minh.
  const conflicting = conflictingQueryParams(req.nextUrl.searchParams, ['keyword', 'offset', 'limit', 'sort', 'order', 'departmentCode']);
  if (conflicting.length > 0) {
    return NextResponse.json(
      { ok: false, error: `Tham số truy vấn bị lặp với giá trị khác nhau: ${conflicting.join(', ')}`, kind: 'VALIDATION' },
      { status: 400 },
    );
  }
  // dot-1597: param trắng = thiếu (sort trắng từng gửi upstream thay
  // mặc định account, limit trắng coerce 0 -> 400), đệm trim (order
  // ' asc ' từng trượt enum).
  const parsed = QuerySchema.safeParse(
    Object.fromEntries(
      [...req.nextUrl.searchParams.entries()]
        .map(([k, v]) => [k, cleanQueryParam(v)] as const)
        .filter(([, v]) => v !== undefined),
    ),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Tham số truy vấn không hợp lệ', kind: 'VALIDATION' },
      { status: 400 },
    );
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
    return usersOk(page.rows, page.total, { departmentFiltered: page.departmentFiltered });
  } catch (e) {
    return usersError(e, 'danh sách người dùng');
  }
}
