import type { NextRequest } from 'next/server';
import { AuthAppRowSchema, BaseApiRegAppRowsSchema } from '@/lib/baseapi';
import { catalogError, catalogOk, catalogUnauthorized, fetchCatalog, getCatalogOperator } from '@/lib/catalog';
import { normalizeRegApp } from '@/lib/reg-apps';
import { mustChangeForbidden } from '@/lib/must-change-password';

/**
 * GET /api/applications — ứng dụng hệ thống đã đăng ký (dot-123 #135).
 * Trước đây stub 503 BLOCKED-NO-API (Application/GetGridJson đọc
 * ISysApplicationRepo của Base Web 5238 .NET); nay dữ liệu thật qua BaseAPI
 * `POST api/system/GetRegAppList` bằng JWT theo user thật (catalog.ts fetchCatalog/getUserToken, mẫu dot-55 + SSO dot-53)
 * (probe-gate dot-123: code 10000, 12 ứng dụng, envelope
 * {AppId:His.NextJS, OrganizeId, Timestamp}). Chỉ đọc, yêu cầu đã login,
 * không trả token ra browser. Endpoint chỉ trả ứng dụng zt=1, không có zt.
 */
export async function GET(req: NextRequest) {
  const operator = getCatalogOperator(req);
  if (!operator) return catalogUnauthorized();
  const mustChange = mustChangeForbidden(req, operator);
  if (mustChange) return mustChange;
  try {
    // dot-2352: schema typed AuthAppVO 6/6 (baseapi.ts) thay
    // object-rỗng passthrough — dòng {}/thiếu danh tính fail
    // 502 tường minh thay vì ứng dụng rỗng giả; []/domain-host
    // trắng thật giữ nguyên qua normalizeRegApp.
    // Vòng 34 S4: nối BaseApiRegAppRowsSchema chốt tầng mảng —
    // trùng authId (khóa chính Sys_Auth_App)/appId/mảng thưa
    // fail-closed 502 tiếng Việt có dấu thay vì tổng ứng dụng
    // giả 200 (đồng bộ đường svc + client regAppRowsState).
    const rows = await fetchCatalog(
      operator,
      { path: 'api/system/GetRegAppList', name: 'GetRegAppList', withOrganizeId: true },
      AuthAppRowSchema,
      BaseApiRegAppRowsSchema,
    );
    return catalogOk(rows.map(normalizeRegApp), 'GetRegAppList');
  } catch (e) {
    return catalogError(e, 'danh sách ứng dụng hệ thống');
  }
}
