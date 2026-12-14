import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { formatDotNetTimestamp } from '@his-next/shared-types';
import type { OperatorModel } from '@his-next/shared-types';
import { baseApi } from './baseapi';
import { authCenterUrl } from './env';
import { decodeJwtExp } from './user-token';

/**
 * Từ điển dùng chung chỉ-đọc — dot-121 (#133, PDS), rút gọn từ web-emr
 * catalog.ts dot-120 (#132): gọi BaseAPI 7001 bằng app-token AuthCenter 8015
 * (His.NextJS → HIS.BaseAPI). Probe-gate dot-121 (2026-12-14):
 * `POST api/system/GetItemDetailsList` envelope
 * {AppId:"His.NextJS", Timestamp ISO8601, OrganizeId} (KHÔNG có field Data —
 * L14-1) → code 10000, 72 loại / 388 mục; thiếu OrganizeId → 40004.
 * Token CHỈ giữ trong bộ nhớ, KHÔNG ghi file/log/commit, KHÔNG trả ra browser.
 * OrganizeId chỉ lấy từ session server-side, client không tự truyền.
 * Schema lỏng (optional + passthrough): vendor trả null ở bất kỳ cột nào,
 * zt lúc string lúc số.
 */

export const CATALOG_APP_ID = 'His.NextJS';
export const CATALOG_TOKEN_TARGET = 'HIS.BaseAPI';

const AppTokenSchema = z.object({ Token: z.string().min(1) }).passthrough();

let _authClient: ApiClient | null = null;
function authClient(): ApiClient {
  _authClient ??= new ApiClient({ baseUrl: authCenterUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _authClient;
}

let cachedAppToken: { token: string; expiresAtMs: number } | null = null;

/** App-token target HIS.BaseAPI; tự xin lại khi hết hạn (theo exp, trước 60s). */
export async function getCatalogAppToken(): Promise<string> {
  if (cachedAppToken && cachedAppToken.expiresAtMs - Date.now() > 60_000) return cachedAppToken.token;
  const res = await authClient().post(
    '/api/Auth/GetAppToken',
    { AppId: CATALOG_APP_ID, Data: CATALOG_TOKEN_TARGET },
    AppTokenSchema,
  );
  const exp = decodeJwtExp(res.Token);
  cachedAppToken = { token: res.Token, expiresAtMs: exp ? exp * 1000 : Date.now() + 60_000 };
  return res.Token;
}

const looseStr = z.union([z.string(), z.number(), z.boolean()]).nullable().optional();
const optStr = z.string().nullable().optional();

/** 1 mục từ điển — probe: {name:"Tap doan", code:"001", zt:"1"}. */
export const SysItemDetailSchema = z
  .object({ name: optStr, code: looseStr, zt: looseStr })
  .passthrough();
export type SysItemDetail = z.infer<typeof SysItemDetailSchema>;

/**
 * 1 loại từ điển — GetItemDetailsList, 72 dòng probe (vd `OrganizeType` 7 mục,
 * `XT_YP_TSSX` 5 mục, `DoctorTitle` 9 mục). `type` là mã hệ thống, hiển thị
 * nguyên văn (probe có cả type trailing-space như `YB_DLBM ` — không trim,
 * tránh lệch khóa hệ thống).
 */
export const SysItemGroupSchema = z
  .object({
    type: z.string(),
    items: z.array(SysItemDetailSchema).nullable().optional(),
  })
  .passthrough();
export type SysItemGroup = z.infer<typeof SysItemGroupSchema>;

export function catalogEnvelope(organizeId: string) {
  return { AppId: CATALOG_APP_ID, Timestamp: formatDotNetTimestamp(), OrganizeId: organizeId };
}

/** OrganizeId gửi upstream = org của user trong session. */
export function resolveOrganizeId(operator: OperatorModel): string {
  return operator.topOrganizeId ?? operator.organizeId ?? '';
}

/**
 * Lấy toàn bộ từ điển dùng chung bằng app-token. Ném lỗi khi upstream lỗi —
 * route map thành 502. OrganizeId rỗng → caller truyền fallback demo
 * (thiếu OrganizeId upstream trả 40004, probe dot-121).
 */
export async function fetchSysItems(organizeId: string): Promise<SysItemGroup[]> {
  if (!organizeId) throw new Error('Phiên đăng nhập thiếu thông tin cơ sở');
  const token = await getCatalogAppToken();
  const rows = await baseApi().post(
    '/api/system/GetItemDetailsList',
    catalogEnvelope(organizeId),
    z.array(SysItemGroupSchema).nullable(),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return rows ?? [];
}
