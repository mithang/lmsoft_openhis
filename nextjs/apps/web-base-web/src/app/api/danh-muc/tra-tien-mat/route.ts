import { NextRequest } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  CashPaySchema,
  fetchCatalog,
  getCatalogOperator,
} from '@/lib/catalog';

/** GET /api/danh-muc/tra-tien-mat — hình thức trả tiền mặt (BaseAPI GetSysForCashPayList, 3 dòng probe). */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/system/GetSysForCashPayList', name: 'GetSysForCashPayList', withOrganizeId: false },
      CashPaySchema,
    );
    return catalogOk(rows, 'GetSysForCashPayList');
  } catch (e) {
    return catalogError(e, 'danh sách hình thức trả tiền mặt');
  }
}
