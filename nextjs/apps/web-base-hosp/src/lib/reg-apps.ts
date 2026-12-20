/**
 * Kiểu + helper thuần cho ứng dụng hệ thống đã đăng ký (AuthAppVO) — dot-123
 * #135. KHÔNG import node:* hay ApiClient, để client component dùng được.
 * Nguồn field: probe-gate dot-123 (GetRegAppList, 12 dòng, code 10000):
 * authId, appId, appName, domain, host, authType. Endpoint KHÔNG trả zt —
 * service lọc zt=1 ở server nên mọi dòng trả về đều đang hoạt động
 * (mẫu SSO web-sso/src/lib/reg-apps.ts dot-53).
 */
export interface RegApp {
  authId: string;
  appId: string;
  appName: string;
  domain: string;
  host: string;
  authType: number | null;
}

// dot-1962: ten/ma dem-trang truthy hien o trong, key/testid/
// selected lech ma da trim; chuan hoa trim ngay khi normalize.
const asString = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const asInt = (v: unknown): number | null => (typeof v === 'number' ? v : null);

/** Chuẩn hóa 1 dòng AuthAppVO — chấp nhận cả camelCase lẫn PascalCase. */
export function normalizeRegApp(raw: unknown): RegApp {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    authId: asString(r.authId ?? r.AuthId),
    appId: asString(r.appId ?? r.AppId),
    appName: asString(r.appName ?? r.AppName),
    domain: asString(r.domain ?? r.Domain),
    host: asString(r.host ?? r.Host),
    authType: asInt(r.authType ?? r.AuthType),
  };
}

/** Nhãn loại cấp quyền (enum AuthType vendor: Web=1, WebApi=2 — mẫu SSO). */
export function authTypeLabel(authType: number | null): string {
  if (authType === 1) return 'Web';
  if (authType === 2) return 'WebApi';
  return authType === null ? 'Không rõ' : `Không rõ (${authType})`;
}

/** Lọc theo từ khóa tên/AppId/domain, không phân biệt hoa/thường. */
export function filterRegApps(apps: RegApp[], keyword: string): RegApp[] {
  const q = keyword.trim().toLowerCase();
  if (!q) return apps;
  return apps.filter((a) => `${a.appName} ${a.appId} ${a.domain}`.toLowerCase().includes(q));
}
