import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { organizeIdMissingResponse, sessionOrganizeId } from '@/lib/org-scope';
import { fetchVisitNum } from '@/lib/visit-num';

/**
 * GET /api/visit-num — số lượng người khám 12 tháng (Home/GetVisitNum).
 * dot-161: gọi HOSP.API POST /api/Base/Home_GetVisitNum qua BFF pattern
 * dot-147 (lib/visit-num.ts). Session bắt buộc; identity/OrganizeId lấy từ
 * session, query client (orgId...) bị bỏ qua. Trả {ok:true,data:{months[12],
 * outpatientTotal,inpatientTotal,hasData}}; upstream lỗi -> 502 trung thực,
 * không số bịa (trước đây 503 BLOCKED-NO-API).
 */
export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  if (!sessionOrganizeId(operator, 'organize')) return organizeIdMissingResponse();
  try {
    const data = await fetchVisitNum(operator);
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không gọi được API gốc') },
      { status: 502 },
    );
  }
}
