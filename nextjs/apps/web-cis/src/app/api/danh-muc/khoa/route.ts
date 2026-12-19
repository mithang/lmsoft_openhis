import { NextRequest } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  DepartSchema,
  fetchCatalog,
  filterByOrg,
  getCatalogOperator,
  resolveOrganizeId,
} from '@/lib/catalog';

/**
 * GET /api/danh-muc/khoa — danh sách khoa (BaseAPI GetsysDepartList, dot-112 #124).
 * Vendor trả TOÀN BỘ khoa zt=1 mọi org (probe: 18 dòng = 17 org demo + 1
 * org khác) vì service bỏ qua OrganizeId → BFF lọc theo org của user,
 * trả kèm `orgFiltered:true`. App-token His.NextJS → HIS.BaseAPI
 * (helper riêng trong `@/lib/catalog` — `manage-api.ts getAppToken`
 * target API.Manage nên không dùng được cho BaseAPI).
 */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/organize/GetsysDepartList', name: 'GetsysDepartList', withOrganizeId: true },
      DepartSchema,
    );
    const filtered = filterByOrg(rows, resolveOrganizeId(operator));
    // keep organizeId: cột "Tổ chức" tường minh ở khoa-phong (dot-1376).
    return catalogOk(filtered, 'GetsysDepartList', { orgFiltered: true }, new Set(['organizeid']));
  } catch (e) {
    return catalogError(e, 'danh sách khoa');
  }
}
