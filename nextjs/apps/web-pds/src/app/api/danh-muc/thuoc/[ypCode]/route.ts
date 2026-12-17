import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ORGANIZE_ID, getMedicineByCode } from '@/lib/pds-api';

/**
 * GET /api/danh-muc/thuoc/[ypCode] — 1 thuốc THẬT qua WebAPI.Manage 8016
 * `GetMedicinePage` với queryParams.ypdm (dot-115 #127, đã verify live:
 * 00001904-1 → Aspirin; mã giả → không tìm thấy).
 * Chưa login → 401; không tìm thấy → 404 (found:false); lỗi upstream → 502.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ ypCode: string }> }) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const { ypCode } = await params;
  const code = decodeURIComponent(ypCode);
  try {
    const organizeId = operator.topOrganizeId?.trim() ? operator.topOrganizeId : DEMO_ORGANIZE_ID;
    const row = await getMedicineByCode(organizeId, code);
    if (!row) {
      return NextResponse.json(
        { ok: false, found: false, error: `Không tìm thấy thuốc với mã ${code}` },
        { status: 404 },
      );
    }
    return NextResponse.json({
      ok: true,
      data: row,
      found: true,
      source: { endpoint: 'GetMedicinePage', queryParams: { ypdm: code } },
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') },
      { status: 502 },
    );
  }
}
