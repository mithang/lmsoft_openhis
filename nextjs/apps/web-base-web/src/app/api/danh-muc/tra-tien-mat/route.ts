import { NextRequest } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  CashPayRowsSchema,
  CashPaySchema,
  fetchCatalog,
  getCatalogOperator,
} from '@/lib/catalog';
import { mustChangeForbidden } from '@/lib/must-change-password';

/** GET /api/danh-muc/tra-tien-mat — hình thức trả tiền mặt (BaseAPI GetSysForCashPayList, 3 dòng probe). */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  const mustChange = mustChangeForbidden(req, operator);
  if (mustChange) return mustChange;
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/system/GetSysForCashPayList', name: 'GetSysForCashPayList', withOrganizeId: false },
      CashPaySchema,
      // Vòng 26 S5b: chốt trùng xjzffsbh + mảng thưa ở tầng
      // mảng; lệch spec -> BAD_SCHEMA -> catalogError 502.
      CashPayRowsSchema,
    );
    return catalogOk(rows, 'GetSysForCashPayList');
  } catch (e) {
    return catalogError(e, 'danh sách hình thức trả tiền mặt');
  }
}
