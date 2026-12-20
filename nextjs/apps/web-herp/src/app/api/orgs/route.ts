import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { fetchOrgsData } from '@/lib/orgs';
import { getSession, SESSION_COOKIE, withSessionRefresh } from '@/lib/session';

/**
 * GET /api/orgs — tổ chức hiện tại + tổ chức con (BaseAPI thật, dot-58 #63).
 * BFF xin JWT theo user thật từ AuthCenter (GetUserToken, caller His.NextJS)
 * rồi gọi OrgList + BuildLoginStatusOpr kèm Bearer; token chỉ giữ ở server,
 * KHÔNG BAO GIỜ trả token ra browser. UserId + OrganizeId lấy từ session
 * server-side — KHÔNG BAO GIỜ lấy từ client/body request.
 * Đã probe sống 2026-12-13: OrgList → code 10000, data [] (rỗng đúng trên
 * demo đơn cơ sở — không phải lỗi); BuildLoginStatusOpr → code 10000,
 * organizeId = topOrganizeId, needChooseOrgFlag = false.
 * Lỗi upstream → 502 với message rõ, KHÔNG giấu lỗi thành danh sách rỗng.
 * 401 khi chưa login. Không trả org giả.
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  try {
    const data = await fetchOrgsData(operator);
    return withSessionRefresh(req, NextResponse.json({ ok: true, data }));
  } catch (e) {
    const detail = friendlyErrorMessage(e, 'Lỗi máy chủ');
    return withSessionRefresh(req, NextResponse.json({ ok: false, error: 'Không tải được danh sách tổ chức thật', detail }, { status: 502 }));
  }
}
