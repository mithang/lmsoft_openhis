import type { NextRequest } from 'next/server';
import { AuthAppRowSchema } from '@/lib/baseapi';
import { catalogError, catalogOk, catalogUnauthorized, fetchCatalog } from '@/lib/catalog';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { applySessionCookie, getOrAdoptSession } from '@/lib/session-adopt';
import { normalizeRegApp } from '@/lib/reg-apps';

/**
 * GET /api/applications — ứng dụng hệ thống đã đăng ký (dot-123 #135).
 * Trước đây stub 503 BLOCKED-NO-API (Application/GetGridJson đọc
 * ISysApplicationRepo của Base HOSP 5233 .NET); nay dữ liệu thật qua BaseAPI
 * `POST api/system/GetRegAppList` bằng app-token His.NextJS → HIS.BaseAPI (catalog.ts fetchCatalog, mẫu dot-112)
 * (probe-gate dot-123: code 10000, 12 ứng dụng, envelope
 * {AppId:His.NextJS, OrganizeId, Timestamp}). Chỉ đọc, yêu cầu đã login,
 * không trả token ra browser. Endpoint chỉ trả ứng dụng zt=1, không có zt.
 */
export async function GET(req: NextRequest) {
  // dot-2519 (X-05): guard adopt/sliding như dot-2416/2418 — BFF hết
  // hạn/mất cookie + SSO còn sống thì mint session mới, SSO chết/thiếu
  // 401 trần; mọi response sau guard bọc applySessionCookie (refresh).
  const resolution = await getOrAdoptSession(req);
  if (!resolution) return catalogUnauthorized();
  // dot-2878 (review156 X-26 residual): phiên hạn chế must-change
  // chặn 403 trước validate/upstream (lib/must-change-password).
  const mustChange = mustChangeForbidden(req, resolution);
  if (mustChange) return mustChange;
  const operator = resolution.operator;
  try {
    // dot-2351: schema typed AuthAppVO 6/6 (baseapi.ts) thay
    // object-rỗng passthrough — dòng {}/thiếu danh tính fail
    // 502 tường minh thay vì ứng dụng rỗng giả; []/domain-host
    // trắng thật giữ nguyên qua normalizeRegApp.
    const rows = await fetchCatalog(
      operator,
      { path: 'api/system/GetRegAppList', name: 'GetRegAppList', withOrganizeId: true },
      AuthAppRowSchema,
    );
    return applySessionCookie(req, resolution, catalogOk(rows.map(normalizeRegApp), 'GetRegAppList'));
  } catch (e) {
    return applySessionCookie(req, resolution, catalogError(e, 'danh sách ứng dụng hệ thống'));
  }
}
