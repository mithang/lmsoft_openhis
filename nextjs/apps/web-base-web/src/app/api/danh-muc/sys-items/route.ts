import { NextRequest } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  fetchCatalog,
  getCatalogOperator,
  SysItemRowsSchema,
  SysItemSchema,
} from '@/lib/catalog';
import { enrichSysItemTypeLabels } from '@/lib/code-lookups';
import { fetchItemsTypeNameMap } from '@/lib/code-lookups-server';
import { mustChangeForbidden } from '@/lib/must-change-password';

/**
 * GET /api/danh-muc/sys-items — từ điển hệ thống nhóm theo `type` (BaseAPI
 * GetItemDetailsList, 72 dòng probe). Vendor chỉ dùng `OrganizeId` top-level
 * (SystemController.cs:99-106, `Request<string>`, `GetItemDetailsList
 * (request.OrganizeId)`); `Data` bị bỏ qua nên BFF gửi đúng body probe
 * (AppId + OrganizeId + Timestamp, không kèm Data/zt).
 * dot-1433: gắn thêm `typeLabel` = "Tên loại (mã)" tra Sys_Items
 * Code→Name qua ItemsType_GetTreeJson (fail-soft: lỗi lookup giữ mã).
 */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  const mustChange = mustChangeForbidden(req, operator);
  if (mustChange) return mustChange;
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/system/GetItemDetailsList', name: 'GetItemDetailsList', withOrganizeId: true },
      SysItemSchema,
      // Vòng 28 S5: chốt tầng mảng thưa (trùng type không chặn).
      SysItemRowsSchema,
    );
    const typeNames = await fetchItemsTypeNameMap(operator);
    return catalogOk(enrichSysItemTypeLabels(rows, typeNames), 'GetItemDetailsList');
  } catch (e) {
    return catalogError(e, 'danh sách từ điển hệ thống');
  }
}
