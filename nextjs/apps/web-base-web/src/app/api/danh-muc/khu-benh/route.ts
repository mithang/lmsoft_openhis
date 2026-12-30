import { NextRequest } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  fetchCatalog,
  getCatalogOperator,
  PatiAreaRowsSchema,
  PatiAreaSchema,
} from '@/lib/catalog';
import { mustChangeForbidden } from '@/lib/must-change-password';

/** GET /api/danh-muc/khu-benh — khu bệnh (BaseAPI GetsysPatiAreaList, 3 dòng probe). */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  const mustChange = mustChangeForbidden(req, operator);
  if (mustChange) return mustChange;
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/organize/GetsysPatiAreaList', name: 'GetsysPatiAreaList', withOrganizeId: true },
      PatiAreaSchema,
      // Vòng 31 S4: chốt tầng mảng trùng bqId (PK xt_bq)/mảng thưa.
      PatiAreaRowsSchema,
    );
    return catalogOk(rows, 'GetsysPatiAreaList');
  } catch (e) {
    return catalogError(e, 'danh sách khu bệnh');
  }
}
