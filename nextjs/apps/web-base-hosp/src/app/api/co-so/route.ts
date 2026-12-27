import type { NextRequest } from 'next/server';
import { catalogError, catalogOk, catalogUnauthorized } from '@/lib/catalog';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
import { getOrgList } from '@/lib/manage-api';
import { normalizeOrg } from '@/lib/orgs';
import { organizeIdMissingResponse, sessionOrganizeId } from '@/lib/org-scope';

/**
 * GET /api/co-so — cơ sở y tế (dot-124 #136, research-15).
 * Dữ liệu thật qua API.Manage 8016 `POST /api/SysOrg/GetOrgList` bằng
 * app-token His.NextJS → API.Manage (manage-api.ts, mẫu dot-119).
 * Probe-gate dot-124: code 10000, 1 dòng {OrganizeId:null, Name}.
 * Chỉ đọc, yêu cầu đã login, không trả token ra browser. Upstream hiện
 * chỉ trả 1 cơ sở demo và không trả mã — không chọn/chuyển cơ sở thật
 * được qua endpoint này (SwithOrg vẫn BLOCKED-NO-API).
 */
export async function GET(req: NextRequest) {
  // dot-2519 (X-05): guard adopt/sliding như dot-2416/2418 — BFF hết
  // hạn/mất cookie + SSO còn sống thì mint session mới, SSO chết/thiếu
  // 401 trần; mọi response sau guard bọc applySessionCookie (refresh).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) return catalogUnauthorized();
  // dot-2878 (review156 X-26 residual): phiên hạn chế must-change
  // chặn 403 trước validate/upstream (lib/must-change-password).
  const mustChange = mustChangeForbidden(req, resolution);
  if (mustChange) return mustChange;
  const operator = resolution.operator;
  try {
    const organizeId = sessionOrganizeId(operator);
    if (!organizeId) return applySessionCookie(req, resolution, organizeIdMissingResponse());
    const rows = await getOrgList(organizeId);
    return applySessionCookie(req, resolution, catalogOk(rows.map(normalizeOrg), 'SysOrg/GetOrgList'));
  } catch (e) {
    return applySessionCookie(req, resolution, catalogError(e, 'danh sách cơ sở y tế'));
  }
}
