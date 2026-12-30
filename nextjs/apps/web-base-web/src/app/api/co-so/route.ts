import type { NextRequest } from 'next/server';
import { catalogError, catalogOk, catalogUnauthorized, getCatalogOperator } from '@/lib/catalog';
import { getOrgList, resolveManageOrganizeId } from '@/lib/manage-api';
import { normalizeOrg } from '@/lib/orgs';
import { mustChangeForbidden } from '@/lib/must-change-password';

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
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  const mustChange = mustChangeForbidden(req, operator);
  if (mustChange) return mustChange;
  try {
    // dot-3353: dùng chung resolveManageOrganizeId như mọi route
    // Manage (dot-3348) — trước đây trim-check nhưng gửi nguyên văn
    // topOrganizeId có khoảng trắng bao lên SysOrg/GetOrgList.
    const organizeId = resolveManageOrganizeId(operator);
    const rows = await getOrgList(organizeId);
    return catalogOk(rows.map(normalizeOrg), 'SysOrg/GetOrgList');
  } catch (e) {
    return catalogError(e, 'danh sách cơ sở y tế');
  }
}
