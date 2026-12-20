import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { intParamOf } from '@/lib/int-param';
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
// dot-2088: z.coerce.number nhan hex/exponent/rong (0x10->16, 1e2->100, ''->0)
// thanh phan trang gia (mau sett dot-1683/cis dot-1756) — chi nguyen thap
// phan thuan qua intParamOf, dang hong -> NaN -> 400 nhu gia tri am/0 cu.
const QuerySchema = z.object({
  keyword: z.string().trim().max(100).optional(),
  offset: z.union([z.string(), z.number()]).transform((v) => (typeof v === 'number' ? v : intParamOf(v, NaN))).pipe(z.number().int().min(0)).default(0),
  limit: z.union([z.string(), z.number()]).transform((v) => (typeof v === 'number' ? v : intParamOf(v, NaN))).pipe(z.number().int().min(1).max(100)).default(20),
  sort: z.string().trim().default('account'),
  order: z.enum(['asc', 'desc']).default('asc'),
  departmentCode: z.string().trim().max(50).optional(),
});

export async function GET(req: NextRequest) {
  const operator = getUsersOperator(req);
  if (!operator) return usersUnauthorized();
  // dot-1946: Object.fromEntries lấy giá trị CUỐI khi query trùng
  // (?keyword=a&keyword=b -> b), lệch mọi route BFF khác dùng
  // searchParams.get (giá trị ĐẦU) và trang /login/dashboard lấy
  // phần tử [0] — dedupe thống nhất giá trị đầu, khóa lạ giữ nguyên
  // cho zod strip như cũ.
  const rawQuery: Record<string, string> = {};
  for (const [key, value] of req.nextUrl.searchParams.entries()) {
    if (!(key in rawQuery)) rawQuery[key] = value;
  }
  // dot-1805: order='ASC'/' desc ' bị enum trần chặn 400 trước khi tới
  // chuẩn hóa order dot-1768 ở lib (vendor order != "asc" -> Desc,
  // sort=Account hoa đã được nhận) -> trim/hoa-thường trước enum,
  // order lạ vẫn 400 như cũ. Không chạm users.ts (union merge-tree).
  if (typeof rawQuery.order === 'string') {
    rawQuery.order = rawQuery.order.trim().toLowerCase();
  }
  const parsed = QuerySchema.safeParse(rawQuery);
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
