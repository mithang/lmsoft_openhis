import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
import { intParamOf } from '@/lib/int-param';
import { getSuppliers, paginateSuppliers } from '@/lib/hosp-api';
import { identityFromOperator } from '@/lib/base-api';
import { organizeIdMissingResponse, sessionOrganizeId } from '@/lib/org-scope';

/**
 * GET /api/hosp/suppliers?keyword=&page=&pageSize= — danh sách nhà cung cấp thuốc (dot-77 #70).
 * BFF gọi HOSP.API 5333 `POST api/MedicineSupplier/Query` bằng GUID token tài khoản dịch vụ
 * (xem lib/hosp-api.ts). Chỉ đọc, yêu cầu đã login. API không có tham số phân trang nên BFF
 * lấy toàn bộ danh sách khớp keyword rồi cắt trang (paginateSuppliers). API chỉ trả 4 field
 * (gysId, gysCode, gysmc, py) — không có liên hệ/địa chỉ/danh sách thuốc theo NCC.
 * List rỗng → `found:false` ("không tìm thấy", KHÔNG phải lỗi).
 */
const QuerySchema = z.object({
  keyword: z.string().trim().max(100).optional().default(''),
  page: z.coerce.number().int().min(1).max(10000).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(10),
});

export async function GET(req: NextRequest) {
  // dot-2418: guard adopt/sliding như base dispatch (dot-2416/2390) —
  // BFF hết hạn + SSO còn sống thì mint session mới, SSO chết/thiếu 401 trần;
  // mọi response sau guard bọc applySessionCookie (refresh Max-Age).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  // dot-2878 (review156 X-26 residual): phiên hạn chế must-change
  // chặn 403 trước validate/upstream (lib/must-change-password).
  const mustChange = mustChangeForbidden(req, resolution);
  if (mustChange) return mustChange;
  const operator = resolution.operator;
  const sp = req.nextUrl.searchParams;
  // dot-2089: như chan-doan — hex/scientific/rỗng không thành trang giả.
  const parsed = QuerySchema.safeParse({
    keyword: sp.get('keyword') ?? undefined,
    page: sp.has('page') ? intParamOf(sp.get('page'), NaN) : undefined,
    pageSize: sp.has('pageSize') ? intParamOf(sp.get('pageSize'), NaN) : undefined,
  });
  if (!parsed.success) {
    return applySessionCookie(req, resolution, NextResponse.json({ ok: false, error: 'Tham số phân trang không hợp lệ' }, { status: 400 }));
  }
  try {
    const organizeId = sessionOrganizeId(operator);
    if (!organizeId) return applySessionCookie(req, resolution, organizeIdMissingResponse());
    // dot-2875: identity phiên thật vào chữ ký identitySig v2.
    const all = await getSuppliers(parsed.data.keyword, organizeId, identityFromOperator(operator));
    const page = paginateSuppliers(all, parsed.data.page, parsed.data.pageSize);
    return applySessionCookie(req, resolution, NextResponse.json({
      ok: true,
      found: page.total > 0,
      data: page.rows,
      total: page.total,
      page: page.page,
      pageSize: page.pageSize,
      totalPages: page.totalPages,
    }));
  } catch (e) {
    return applySessionCookie(req, resolution, NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được danh sách nhà cung cấp') },
      { status: 502 },
    ));
  }
}
