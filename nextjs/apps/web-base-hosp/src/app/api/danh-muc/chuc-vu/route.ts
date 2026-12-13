import { NextRequest } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  fetchCatalog,
  getCatalogOperator,
  StaffDutySchema,
} from '@/lib/catalog';

/**
 * GET /api/danh-muc/chuc-vu — chức vụ nhân viên (BaseAPI GetsysStaffDutyList,
 * 10 dòng probe, dot-112 #124). App-token His.NextJS → HIS.BaseAPI.
 */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/organize/GetsysStaffDutyList', name: 'GetsysStaffDutyList', withOrganizeId: true },
      StaffDutySchema,
    );
    return catalogOk(rows, 'GetsysStaffDutyList');
  } catch (e) {
    return catalogError(e, 'danh sách chức vụ');
  }
}
