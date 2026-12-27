import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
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
  if (!sessionOrganizeId(operator, 'organize')) return applySessionCookie(req, resolution, organizeIdMissingResponse());
  try {
    const data = await fetchVisitNum(operator);
    return applySessionCookie(req, resolution, NextResponse.json({ ok: true, data }));
  } catch (e) {
    return applySessionCookie(req, resolution, NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không gọi được API gốc') },
      { status: 502 },
    ));
  }
}
