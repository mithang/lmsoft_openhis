import { NextRequest } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  fetchCatalog,
  getCatalogOperator,
  PatientNatureRowsSchema,
  PatientNatureSchema,
} from '@/lib/catalog';
import { mustChangeForbidden } from '@/lib/must-change-password';

/** GET /api/danh-muc/tinh-chat-benh-nhan — tính chất bệnh nhân (BaseAPI GetsysPatientNatureList, 3 dòng probe). */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  const mustChange = mustChangeForbidden(req, operator);
  if (mustChange) return mustChange;
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/organize/GetsysPatientNatureList', name: 'GetsysPatientNatureList', withOrganizeId: true },
      PatientNatureSchema,
      // Vòng 32 S4: chốt tầng mảng trùng brxzbh ([Key] xt_brxz)/thưa.
      PatientNatureRowsSchema,
    );
    return catalogOk(rows, 'GetsysPatientNatureList');
  } catch (e) {
    return catalogError(e, 'danh sách tính chất bệnh nhân');
  }
}
