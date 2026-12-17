import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID, getMedicinePage, parsePageParams } from '@/lib/pds-api';

/**
 * GET /api/danh-muc/thuoc — danh mục thuốc THẬT qua WebAPI.Manage 8016
 * `POST /api/BaseData/GetMedicinePage` (app-token PDS → API.Manage,
 * dot-115 #127; probe-gate 2026-12-14 total 300).
 * Phân trang server-side; keyword khớp ypCode hoặc ypmc.Contains.
 * Chưa login → 401; tham số phân trang sai → 400; lỗi upstream → 502.
 * Token chỉ ở server, không trả ra browser.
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
    const organizeId = operator.topOrganizeId?.trim() ? operator.topOrganizeId : DEMO_ORGANIZE_ID;
    const page = await getMedicinePage(organizeId, {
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
      source: { endpoint: 'GetMedicinePage' },
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') },
      { status: 502 },
    );
  }
}
