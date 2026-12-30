import { NextRequest } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  FailedCodeMessageSchema,
  fetchCatalog,
  getCatalogOperator,
} from '@/lib/catalog';
import { mustChangeForbidden } from '@/lib/must-change-password';

/**
 * GET /api/danh-muc/ma-loi — mã lỗi (BaseAPI GetSysFailedCodeMessageMapList).
 * Probe: 0 dòng là DỮ LIỆU THẬT (bảng Sys_FailedCodeMessageMapp trên Base DB
 * đang trống) — trả rỗng trung thực, KHÔNG 404. Chỉ kèm `note` khi rỗng.
 */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  const mustChange = mustChangeForbidden(req, operator);
  if (mustChange) return mustChange;
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/organize/GetSysFailedCodeMessageMapList', name: 'GetSysFailedCodeMessageMapList', withOrganizeId: true },
      FailedCodeMessageSchema,
    );
    return catalogOk(
      rows,
      'GetSysFailedCodeMessageMapList',
      rows.length === 0
        ? { note: 'Bảng mã lỗi hiện chưa có dữ liệu nên danh sách trống.' }
        : undefined,
    );
  } catch (e) {
    return catalogError(e, 'danh sách mã lỗi');
  }
}
