import { NextRequest } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  fetchCatalog,
  getCatalogOperator,
  NationalitySchema,
} from '@/lib/catalog';

/**
 * GET /api/danh-muc/quoc-tich — quốc tịch (BaseAPI GetsysNationalityList,
 * 262 dòng probe, dot-112 #124). App-token His.NextJS → HIS.BaseAPI.
 */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/system/GetsysNationalityList', name: 'GetsysNationalityList', withOrganizeId: false },
      NationalitySchema,
    );
    return catalogOk(rows, 'GetsysNationalityList');
  } catch (e) {
    return catalogError(e, 'danh sách quốc tịch');
  }
}
