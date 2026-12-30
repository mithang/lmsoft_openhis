import { NextRequest } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  fetchCatalog,
  getCatalogOperator,
  StaffDutyRowsSchema,
  StaffDutySchema,
} from '@/lib/catalog';
import { mustChangeForbidden } from '@/lib/must-change-password';

/** GET /api/danh-muc/chuc-vu — chức vụ nhân viên (BaseAPI GetsysStaffDutyList, 10 dòng probe). */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  const mustChange = mustChangeForbidden(req, operator);
  if (mustChange) return mustChange;
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/organize/GetsysStaffDutyList', name: 'GetsysStaffDutyList', withOrganizeId: true },
      StaffDutySchema,
      // Vòng 27 S4: chốt tầng mảng trùng danh tính/mảng thưa.
      StaffDutyRowsSchema,
    );
    return catalogOk(rows, 'GetsysStaffDutyList');
  } catch (e) {
    return catalogError(e, 'danh sách chức vụ');
  }
}
