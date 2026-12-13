import { NextRequest } from 'next/server';
import {
  catalogError,
  catalogOk,
  catalogUnauthorized,
  fetchCatalog,
  getCatalogOperator,
  SysItemSchema,
} from '@/lib/catalog';

/**
 * GET /api/danh-muc/sys-items — từ điển hệ thống nhóm theo `type` (BaseAPI
 * GetItemDetailsList, 72 dòng probe). Vendor chỉ dùng `OrganizeId` top-level
 * (SystemController.cs:99-106, `Request<string>`, `GetItemDetailsList
 * (request.OrganizeId)`); `Data` bị bỏ qua nên BFF gửi đúng body probe
 * (AppId + OrganizeId + Timestamp, không kèm Data/zt).
 */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/system/GetItemDetailsList', name: 'GetItemDetailsList', withOrganizeId: true },
      SysItemSchema,
    );
    return catalogOk(rows, 'GetItemDetailsList');
  } catch (e) {
    return catalogError(e, 'danh sách từ điển hệ thống');
  }
}
