import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
import { getChargeItemPage, parsePageParams } from '@/lib/manage-api';
import { organizeIdMissingResponse, sessionOrganizeId } from '@/lib/org-scope';

/**
 * GET /api/danh-muc/thu-phi — hạng mục thu phí THẬT qua WebAPI.Manage 8016
 * `POST /api/BaseData/GetChargeItemPage` (app-token PDS → API.Manage, dot-81).
 * Phân trang server-side; keyword khớp sfxmCode hoặc sfxmmc.Contains; lọc nhóm
 * theo `category` qua queryParams.code (khớp sfdlCode hoặc sfxmCode — nhóm 104
 * trả 0 dòng thật vì không có hạng mục nào mang sfdlCode 104).
 * KHÔNG dùng GetChargeItemList (quirk vendor: keyword rỗng → LIKE NULL → 0 dòng).
 * Chưa login → 401; tham số phân trang sai → 400; lỗi upstream → 502.
 */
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
  let params: { page: number; pageSize: number };
  try {
    params = parsePageParams(req.nextUrl.searchParams);
  } catch (e) {
    return applySessionCookie(req, resolution, NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Tham số không hợp lệ') },
      { status: 400 },
    ));
  }
  try {
    const organizeId = sessionOrganizeId(operator);
    if (!organizeId) return applySessionCookie(req, resolution, organizeIdMissingResponse());
    const page = await getChargeItemPage(organizeId, {
      keyword: req.nextUrl.searchParams.get('keyword') ?? '',
      categoryCode: req.nextUrl.searchParams.get('category') ?? '',
      page: params.page,
      pageSize: params.pageSize,
    });
    return applySessionCookie(req, resolution, NextResponse.json({
      ok: true,
      data: page.rows,
      total: page.total,
      page: page.page,
      pageSize: page.pageSize,
      totalPages: page.totalPages,
      found: page.rows.length > 0,
      source: { endpoint: 'GetChargeItemPage' },
    }));
  } catch (e) {
    return applySessionCookie(req, resolution, NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') },
      { status: 502 },
    ));
  }
}
