import { NextRequest } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  fetchCatalog,
  getCatalogOperator,
  PatientNatureSchema,
} from '@/lib/catalog';

/** GET /api/danh-muc/tinh-chat-benh-nhan — tính chất bệnh nhân (BaseAPI GetsysPatientNatureList, 3 dòng probe). */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/organize/GetsysPatientNatureList', name: 'GetsysPatientNatureList', withOrganizeId: true },
      PatientNatureSchema,
    );
    return catalogOk(rows, 'GetsysPatientNatureList');
  } catch (e) {
    return catalogError(e, 'danh sách tính chất bệnh nhân');
  }
}
