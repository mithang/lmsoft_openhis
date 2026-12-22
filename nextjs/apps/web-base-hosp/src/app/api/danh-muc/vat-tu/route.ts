import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { getMaterialItemPage, parsePageParams } from '@/lib/manage-api';
import { organizeIdMissingResponse, sessionOrganizeId } from '@/lib/org-scope';

/**
 * GET /api/danh-muc/vat-tu — vật tư THẬT qua WebAPI.Manage 8016
 * `POST /api/BaseData/GetMaterialItemPage` (app-token PDS → API.Manage, dot-81).
 * Demo total 0 (sfdlCode='18', không có vật tư) — endpoint chạy đúng (code 10000),
 * BFF trả total 0 + data [] trung thực, UI hiện empty-state.
 * KHÔNG dùng GetMaterialItemList (quirk vendor: keyword rỗng → LIKE NULL → 0 dòng).
 * Chưa login → 401; tham số phân trang sai → 400; lỗi upstream → 502.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  let params: { page: number; pageSize: number };
  try {
    params = parsePageParams(req.nextUrl.searchParams);
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Tham số không hợp lệ') },
      { status: 400 },
    );
  }
  try {
    const organizeId = sessionOrganizeId(operator);
    if (!organizeId) return organizeIdMissingResponse();
    const page = await getMaterialItemPage(organizeId, {
      keyword: req.nextUrl.searchParams.get('keyword') ?? '',
      page: params.page,
      pageSize: params.pageSize,
    });
    return NextResponse.json({
      ok: true,
      data: page.rows,
      total: page.total,
      page: page.page,
      pageSize: page.pageSize,
      totalPages: page.totalPages,
      found: page.rows.length > 0,
      source: { endpoint: 'GetMaterialItemPage' },
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') },
      { status: 502 },
    );
  }
}
