import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { catalogError, catalogOk, catalogUnauthorized, fetchCatalog, getCatalogOperator } from '@/lib/catalog';
import { normalizeRegApp } from '@/lib/reg-apps';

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
  try {
    const rows = await fetchCatalog(
      operator,
      { path: 'api/system/GetRegAppList', name: 'GetRegAppList', withOrganizeId: true },
      z.object({}).passthrough(),
    );
    return catalogOk(rows.map(normalizeRegApp), 'GetRegAppList');
  } catch (e) {
    return catalogError(e, 'danh sách ứng dụng hệ thống');
  }
}
