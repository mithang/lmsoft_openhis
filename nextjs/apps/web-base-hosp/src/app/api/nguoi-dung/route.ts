import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { intParamOf } from '@/lib/int-param';
import {
  fetchSysUserPage,
  usersError,
  usersOk,
  usersUnauthorized,
} from '@/lib/users';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';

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
  offset: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.string().trim().default('account'),
  order: z.enum(['asc', 'desc']).default('asc'),
  departmentCode: z.string().trim().max(50).optional(),
});

export async function GET(req: NextRequest) {
  // dot-2519 (X-05): guard adopt/sliding như dot-2416/2418 — BFF hết
  // hạn/mất cookie + SSO còn sống thì mint session mới, SSO chết/thiếu
  // 401 trần; mọi response sau guard bọc applySessionCookie (refresh).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) return usersUnauthorized();
  // dot-2878 (review156 X-26 residual): phiên hạn chế must-change
  // chặn 403 trước validate/upstream (lib/must-change-password).
  const mustChange = mustChangeForbidden(req, resolution);
  if (mustChange) return mustChange;
  const operator = resolution.operator;
  // dot-2089: z.coerce.number nhận offset=0x10/limit=1e2/offset= (rỗng->0)
  // thành phân trang giả (mẫu sett dot-1683) — hỏng -> NaN -> 400.
  const rawQuery: Record<string, unknown> = Object.fromEntries(req.nextUrl.searchParams.entries());
  for (const k of ['offset', 'limit'] as const) {
    if (k in rawQuery) rawQuery[k] = intParamOf(rawQuery[k] as string, NaN);
  }
  const parsed = QuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    return applySessionCookie(req, resolution, NextResponse.json(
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
    return applySessionCookie(req, resolution, usersOk(page.rows, page.total, { departmentFiltered: page.departmentFiltered }));
  } catch (e) {
    return applySessionCookie(req, resolution, usersError(e, 'danh sách người dùng'));
  }
}
