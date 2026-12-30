import { NextRequest } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  fetchCatalog,
  getCatalogOperator,
  NationalityRowsSchema,
  NationalitySchema,
} from '@/lib/catalog';
import { mustChangeForbidden } from '@/lib/must-change-password';

/** GET /api/danh-muc/quoc-tich — quốc tịch (BaseAPI GetsysNationalityList, 262 dòng probe). */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  const mustChange = mustChangeForbidden(req, operator);
  if (mustChange) return mustChange;
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/system/GetsysNationalityList', name: 'GetsysNationalityList', withOrganizeId: false },
      NationalitySchema,
      // Vòng 32 S4: chốt tầng mảng trùng gjId (PK identity xt_gj)/thưa.
      NationalityRowsSchema,
    );
    return catalogOk(rows, 'GetsysNationalityList');
  } catch (e) {
    return catalogError(e, 'danh sách quốc tịch');
  }
}
