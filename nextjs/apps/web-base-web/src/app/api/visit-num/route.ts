import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE, withSessionRefresh } from '@/lib/session';
import { fetchVisitNum } from '@/lib/visit-num';
import { mustChangeForbidden } from '@/lib/must-change-password';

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
    // Vòng 34 S5: 401 guard no-store tường minh như response auth
    // khác (nhánh sau guard đã qua withSessionRefresh).
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập không hợp lệ' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  const mustChange = mustChangeForbidden(req, operator);
  if (mustChange) return mustChange;
  try {
    const data = await fetchVisitNum(operator);
    // dot-3395: qua guard rồi thì đồng bộ cookie trượt (throttle 60s).
    return withSessionRefresh(req, NextResponse.json({ ok: true, data }));
  } catch (e) {
    return withSessionRefresh(
      req,
      NextResponse.json(
        { ok: false, error: friendlyErrorMessage(e, 'Không gọi được API gốc') },
        { status: 502 },
      ),
    );
  }
}
