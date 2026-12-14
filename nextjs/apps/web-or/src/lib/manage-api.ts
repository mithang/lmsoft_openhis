import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { authCenterUrl, manageApiUrl } from './env';
import { decodeJwtExp } from './user-token';

/**
 * Client BFF gọi WebAPI.Manage 8016 — dot-125 (#137, OR), rút gọn từ
 * web-emr manage-api dot-120 (chỉ HisDoctorQuery). App-token AuthCenter
 * 8015 His.NextJS → API.Manage, cache in-memory theo exp, KHÔNG ghi
 * file/log, KHÔNG trả ra browser. Envelope {AppId, OrganizeId, Timestamp,
 * Data}. Probe-gate dot-125: HisDoctorQuery code 10000, 14 dòng / 6 người
 * duy nhất (000000 ×8, xzadmin ×2, bacsi/dieuduong/duocsi/thungan ×1),
 * RYLXDH toàn null. Tên/chức vụ nguyên văn, không tự dịch.
 */

export const MANAGE_APP_ID = 'His.NextJS';
export const MANAGE_TOKEN_TARGET = 'API.Manage';
export const DEMO_ORGANIZE_ID = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

const AppTokenSchema = z.object({ Token: z.string().min(1) }).passthrough();

let _authClient: ApiClient | null = null;
function authClient(): ApiClient {
  _authClient ??= new ApiClient({ baseUrl: authCenterUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _authClient;
}

let _manageClient: ApiClient | null = null;
function manageClient(): ApiClient {
  _manageClient ??= new ApiClient({ baseUrl: manageApiUrl(), timeoutMs: 30000, maxRetries: 1 });
  return _manageClient;
}

let cachedAppToken: { token: string; expiresAtMs: number } | null = null;

/** App-token target API.Manage; tự xin lại khi hết hạn (theo exp, trước 60s). */
export async function getAppToken(): Promise<string> {
  if (cachedAppToken && cachedAppToken.expiresAtMs - Date.now() > 60_000) return cachedAppToken.token;
  const res = await authClient().post(
    '/api/Auth/GetAppToken',
    { AppId: MANAGE_APP_ID, Data: MANAGE_TOKEN_TARGET },
    AppTokenSchema,
  );
  const exp = decodeJwtExp(res.Token);
  cachedAppToken = { token: res.Token, expiresAtMs: exp ? exp * 1000 : Date.now() + 60_000 };
  return res.Token;
}

export function formatManageTimestamp(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export function manageEnvelope<T>(data: T, organizeId: string) {
  return { AppId: MANAGE_APP_ID, OrganizeId: organizeId, Timestamp: formatManageTimestamp(), Data: data };
}

const nullableStr = z.string().nullable().optional();

/** Nhân viên/bác sĩ HIS theo chức vụ — 14 dòng probe dot-125; RYLXDH toàn null. */
export const HisDoctorSchema = z
  .object({
    RYDM: nullableStr, RYXM: nullableStr, RYGW: nullableStr, RYDM_HIS: nullableStr,
    RYLXDH: nullableStr, RYKSJS: nullableStr, RYZC: nullableStr,
  })
  .passthrough();
export type HisDoctor = z.infer<typeof HisDoctorSchema>;

export async function getHisDoctor(organizeId: string): Promise<HisDoctor[]> {
  const token = await getAppToken();
  return manageClient().post(
    '/api/lis/HisDoctorQuery',
    manageEnvelope({}, organizeId),
    z.array(HisDoctorSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
}
