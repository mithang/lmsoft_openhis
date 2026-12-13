import { NextRequest } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  fetchCatalog,
  getCatalogOperator,
  WardDeptRelationSchema,
} from '@/lib/catalog';

/**
 * GET /api/danh-muc/khu-theo-khoa — quan hệ khoa–khu (BaseAPI
 * GetsysWardDeptRelation, 4 dòng probe). Vendor chỉ nhận OrganizeId
 * (`GetWardbyDept(OrganizeId, null, null)`), KHÔNG nhận DeptId nên route
 * này không có tham số lọc theo khoa — trả toàn bộ quan hệ của org.
 */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/organize/GetsysWardDeptRelation', name: 'GetsysWardDeptRelation', withOrganizeId: true },
      WardDeptRelationSchema,
    );
    return catalogOk(rows, 'GetsysWardDeptRelation', {
      note: 'Endpoint vendor chỉ nhận OrganizeId, không hỗ trợ lọc theo khoa (DeptId).',
    });
  } catch (e) {
    return catalogError(e, 'danh sách quan hệ khoa – khu bệnh');
  }
}
