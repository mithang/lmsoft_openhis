import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { getPatiAreas } from '@/lib/ward-bed';
import { organizeIdMissingResponse, sessionOrganizeId } from '@/lib/org-scope';

/**
 * GET /api/danh-muc/khu-benh — khu bệnh THẬT qua BaseAPI
 * POST api/organize/GetsysPatiAreaList bằng app-token AuthCenter
 * (His.NextJS → HIS.BaseAPI, dot-78, probe 3 dòng).
 * Chưa login → 401; lỗi upstream → 502; rỗng → found:false + data [].
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const organizeId = sessionOrganizeId(operator);
    if (!organizeId) return organizeIdMissingResponse();
    const data = await getPatiAreas(organizeId);
    return NextResponse.json({
      ok: true,
      data,
      total: data.length,
      found: data.length > 0,
      source: { endpoint: 'GetsysPatiAreaList' },
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') },
      { status: 502 },
    );
  }
}
