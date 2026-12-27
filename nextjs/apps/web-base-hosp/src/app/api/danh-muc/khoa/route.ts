import { NextRequest } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  DepartSchema,
  fetchCatalog,
  filterByOrg,
  resolveOrganizeId,
} from '@/lib/catalog';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';

/**
 * GET /api/danh-muc/khoa — danh sách khoa (BaseAPI GetsysDepartList, dot-112 #124).
 * Vendor trả TOÀN BỘ khoa zt=1 mọi org (probe: 18 dòng = 17 org demo + 1
 * org khác) vì service bỏ qua OrganizeId → BFF lọc theo org của user,
 * trả kèm `orgFiltered:true`. App-token His.NextJS → HIS.BaseAPI.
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
    const rows = await fetchCatalog(
      operator,
      { path: 'api/organize/GetsysDepartList', name: 'GetsysDepartList', withOrganizeId: true },
      DepartSchema,
    );
    const filtered = filterByOrg(rows, resolveOrganizeId(operator));
    return applySessionCookie(req, resolution, catalogOk(filtered, 'GetsysDepartList', { orgFiltered: true }));
  } catch (e) {
    return applySessionCookie(req, resolution, catalogError(e, 'danh sách khoa'));
  }
}
