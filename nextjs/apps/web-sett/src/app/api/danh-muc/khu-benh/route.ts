import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getPatiAreas } from '@/lib/admin-ops';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { resolveTopOrganizeId } from '@/lib/catalog';

/**
 * GET /api/danh-muc/khu-benh — danh sách khu bệnh THẬT qua BaseAPI 7001
 * (POST api/organize/GetsysPatiAreaList — app-token AuthCenter, xem
 * lib/admin-ops.ts; probe live dot-78: 3 khu zt=1). Không mock.
 * Rỗng thật -> 200 với `data: []` + note (kết quả đúng, không phải lỗi).
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const data = await getPatiAreas(resolveTopOrganizeId(operator));
    return NextResponse.json({
      ok: true,
      data,
      note: data.length === 0 ? 'BaseAPI không trả khu bệnh nào — kết quả đúng, không phải lỗi.' : undefined,
    });
  } catch (e) {
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 });
  }
}
