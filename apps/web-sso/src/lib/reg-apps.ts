/**
 * Kiểu + helper thuần cho ứng dụng đã đăng ký (AuthAppVO) — KHÔNG import
 * node:* hay ApiClient, để client component (AppsClient) dùng được.
 * Nguồn field: openhis-core AuthAppVO (AuthId, AppId, AppName, Domain, Host,
 * AuthType 1=Web, 2=WebApi). Endpoint KHÔNG trả zt — service lọc zt=1 ở
 * server nên mọi dòng trả về đều đang hoạt động.
 */
export interface RegApp {
  authId: string;
  appId: string;
  appName: string;
  domain: string;
  host: string;
  authType: number | null;
}

const asString = (v: unknown): string => (typeof v === 'string' ? v : '');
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

/** Nhãn loại cấp quyền (enum AuthType vendor: Web=1, WebApi=2). */
export function authTypeLabel(authType: number | null): string {
  if (authType === 1) return 'Web';
  if (authType === 2) return 'WebApi';
  return authType === null ? 'Không rõ' : `Không rõ (${authType})`;
}
