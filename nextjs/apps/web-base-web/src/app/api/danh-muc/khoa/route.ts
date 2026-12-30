import { NextRequest } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  DepartRowsSchema,
  DepartSchema,
  fetchCatalog,
  filterByOrg,
  getCatalogOperator,
  resolveOrganizeId,
} from '@/lib/catalog';
import { mustChangeForbidden } from '@/lib/must-change-password';

/**
 * GET /api/danh-muc/khoa — danh sách khoa (BaseAPI GetsysDepartList).
 * Vendor trả TOÀN BỘ khoa zt=1 mọi org (probe: 18 dòng = 17 org demo + 1
 * org khác) vì service bỏ qua OrganizeId → BFF lọc theo org của user,
 * trả kèm `orgFiltered:true`.
 */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  const mustChange = mustChangeForbidden(req, operator);
  if (mustChange) return mustChange;
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/organize/GetsysDepartList', name: 'GetsysDepartList', withOrganizeId: true },
      DepartSchema,
      // Vòng 29 S4: chốt tầng mảng trùng id (PK)/mảng thưa.
      DepartRowsSchema,
    );
    const filtered = filterByOrg(rows, resolveOrganizeId(operator));
    return catalogOk(filtered, 'GetsysDepartList', { orgFiltered: true });
  } catch (e) {
    return catalogError(e, 'danh sách khoa');
  }
}
