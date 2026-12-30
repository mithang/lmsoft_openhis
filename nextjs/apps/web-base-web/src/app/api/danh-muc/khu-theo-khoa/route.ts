import { NextRequest } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  fetchCatalog,
  getCatalogOperator,
  WardDeptRelationRowsSchema,
  WardDeptRelationSchema,
} from '@/lib/catalog';
import { mustChangeForbidden } from '@/lib/must-change-password';

/**
 * GET /api/danh-muc/khu-theo-khoa — quan hệ khoa–khu (BaseAPI
 * GetsysWardDeptRelation, 4 dòng probe). Vendor chỉ nhận OrganizeId
 * (`GetWardbyDept(OrganizeId, null, null)`), KHÔNG nhận DeptId nên route
 * này không có tham số lọc theo khoa — trả toàn bộ quan hệ của org.
 */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  const mustChange = mustChangeForbidden(req, operator);
  if (mustChange) return mustChange;
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/organize/GetsysWardDeptRelation', name: 'GetsysWardDeptRelation', withOrganizeId: true },
      WardDeptRelationSchema,
      // Vòng 31 S4: chốt tầng mảng thưa (SQL gốc không DISTINCT nên không xét trùng cặp).
      WardDeptRelationRowsSchema,
    );
    return catalogOk(rows, 'GetsysWardDeptRelation', {
      note: 'Hệ thống gốc chỉ nhận mã tổ chức, không hỗ trợ lọc theo khoa.',
    });
  } catch (e) {
    return catalogError(e, 'danh sách quan hệ khoa – khu bệnh');
  }
}
