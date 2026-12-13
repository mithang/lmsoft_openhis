import { NextRequest } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  fetchCatalog,
  getCatalogOperator,
  NationSchema,
} from '@/lib/catalog';

/**
 * GET /api/danh-muc/dan-toc — dân tộc (BaseAPI GetsysNationList, 71 dòng probe,
 * dot-112 #124). App-token His.NextJS → HIS.BaseAPI.
 */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/system/GetsysNationList', name: 'GetsysNationList', withOrganizeId: false },
      NationSchema,
    );
    return catalogOk(rows, 'GetsysNationList');
  } catch (e) {
    return catalogError(e, 'danh sách dân tộc');
  }
}
