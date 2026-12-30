import { NextRequest } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  fetchCatalog,
  getCatalogOperator,
  MajorClassRowsSchema,
  MajorClassSchema,
} from '@/lib/catalog';
import { mustChangeForbidden } from '@/lib/must-change-password';

/** GET /api/danh-muc/nhom-thu-phi — nhóm thu phí (BaseAPI GetsysMajorClassList, 57 dòng probe). */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  const mustChange = mustChangeForbidden(req, operator);
  if (mustChange) return mustChange;
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/organize/GetsysMajorClassList', name: 'GetsysMajorClassList', withOrganizeId: true },
      MajorClassSchema,
      // Vòng 30 S4: chốt tầng mảng trùng dlId (PK identity)/mảng thưa.
      MajorClassRowsSchema,
    );
    return catalogOk(rows, 'GetsysMajorClassList');
  } catch (e) {
    return catalogError(e, 'danh sách nhóm thu phí');
  }
}
