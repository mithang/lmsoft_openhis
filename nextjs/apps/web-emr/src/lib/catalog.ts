import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { formatDotNetTimestamp } from '@his-next/shared-types';
import type { OperatorModel } from '@his-next/shared-types';
import { baseApi } from './baseapi';
import { authCenterUrl } from './env';
import { decodeJwtExp } from './user-token';

/**
 * Danh mục dùng chung chỉ-đọc — dot-120 (#132, EMR), rút gọn từ web-cis
 * catalog.ts dot-112 (#124): gọi BaseAPI 7001 bằng app-token AuthCenter 8015
 * (His.NextJS → HIS.BaseAPI). Probe-gate dot-120: khoa 18 thô (lọc org → 17),
 * dân tộc 71, quốc tịch 262, chức vụ 10, khu bệnh 3 — code 10000.
 * Token CHỈ giữ trong bộ nhớ, KHÔNG ghi file/log/commit, KHÔNG trả ra browser.
 * Envelope: {AppId:"His.NextJS", Timestamp ISO8601, OrganizeId?} (không Data).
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
const optNum = z.number().nullable().optional();
const optBool = z.boolean().nullable().optional();

/** Khoa — GetsysDepartList, 18 dòng probe (17 org demo + 1 org khác). */
export const DepartSchema = z
  .object({
    id: optStr, organizeId: optStr, topOrganizeId: optStr, parentId: optStr,
    name: optStr, code: optStr, py: optStr, mzzybz: optNum, yjbz: optBool,
    px: looseStr, zt: looseStr, zxks: looseStr, ybksbm: optStr,
  })
  .passthrough();
export type Depart = z.infer<typeof DepartSchema>;

/** Dân tộc — GetsysNationList, 71 dòng. */
export const NationSchema = z
  .object({ mzId: optNum, mzCode: optStr, mzmc: optStr, py: optStr, zt: looseStr })
  .passthrough();
export type Nation = z.infer<typeof NationSchema>;

/** Quốc tịch — GetsysNationalityList, 262 dòng. */
export const NationalitySchema = z
  .object({ gjId: optNum, gjCode: optStr, gjmc: optStr, py: optStr, zt: looseStr })
  .passthrough();
export type Nationality = z.infer<typeof NationalitySchema>;

/** Chức vụ / nhân viên theo chức vụ — GetsysStaffDutyList, 10 dòng. */
export const StaffDutySchema = z
  .object({
    staffId: optStr, staffName: optStr, staffPY: optStr, staffGh: optStr,
    organizeId: optStr, dutyCode: optStr, dutyName: optStr, zt: looseStr, kflb: optStr,
  })
  .passthrough();
export type StaffDuty = z.infer<typeof StaffDutySchema>;

/** Khu bệnh — GetsysPatiAreaList, 3 dòng. */
export const PatiAreaSchema = z
  .object({ bqId: optNum, bqCode: optStr, bqmc: optStr, organizeId: optStr, py: optStr, zt: looseStr })
  .passthrough();
export type PatiArea = z.infer<typeof PatiAreaSchema>;

export function catalogEnvelope(organizeId?: string | null) {
  const body: Record<string, unknown> = { AppId: CATALOG_APP_ID, Timestamp: formatDotNetTimestamp() };
  if (organizeId) body['OrganizeId'] = organizeId;
  return body;
}

/** OrganizeId gửi upstream = org của user trong session. */
export function resolveOrganizeId(operator: OperatorModel): string {
  return operator.topOrganizeId ?? operator.organizeId ?? '';
}

type OrgRow = Record<string, unknown>;

/**
 * Lọc theo org của user. GetsysDepartList trả toàn bộ khoa mọi org (service
 * bỏ qua OrganizeId) nên BFF tự lọc: giữ dòng organizeId/topOrganizeId trùng
 * org user (không phân biệt hoa/thường); dòng thiếu cả hai thì giữ.
 */
export function filterByOrg<T extends OrgRow>(rows: T[], organizeId: string): T[] {
  if (!organizeId) return rows;
  const want = organizeId.toLowerCase();
  return rows.filter((r) => {
    const org = typeof r['organizeId'] === 'string' ? r['organizeId'].toLowerCase() : null;
    const top = typeof r['topOrganizeId'] === 'string' ? r['topOrganizeId'].toLowerCase() : null;
    if (!org && !top) return true;
    return org === want || top === want;
  });
}

export interface CatalogCall {
  path: string;
  name: string;
  withOrganizeId: boolean;
}

/** Gọi 1 endpoint danh mục BaseAPI bằng app-token. Ném lỗi khi upstream lỗi. */
export async function fetchCatalog<T>(
  operator: OperatorModel,
  call: CatalogCall,
  rowSchema: z.ZodType<T>,
): Promise<T[]> {
  const organizeId = call.withOrganizeId ? resolveOrganizeId(operator) : '';
  if (call.withOrganizeId && !organizeId) throw new Error('Phiên đăng nhập thiếu thông tin cơ sở');
  const token = await getCatalogAppToken();
  const rows = await baseApi().post(
    `/${call.path.replace(/^\/+/, '')}`,
    catalogEnvelope(call.withOrganizeId ? organizeId : undefined),
    z.array(rowSchema).nullable(),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return rows ?? [];
}
