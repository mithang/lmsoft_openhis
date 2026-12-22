import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { getMedicineByCode } from '@/lib/manage-api';
import { organizeIdMissingResponse, sessionOrganizeId } from '@/lib/org-scope';

/**
 * GET /api/danh-muc/thuoc/[ypCode] — 1 thuốc THẬT qua WebAPI.Manage 8016
 * `GetMedicinePage` với queryParams.ypdm (dot-81, đã verify live).
 * Chưa login → 401; không tìm thấy → 404 (found:false); lỗi upstream → 502.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ ypCode: string }> }) {
  const operator = getSession(_req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const { ypCode } = await params;
  const code = decodeURIComponent(ypCode);
  try {
    const organizeId = sessionOrganizeId(operator);
    if (!organizeId) return organizeIdMissingResponse();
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
