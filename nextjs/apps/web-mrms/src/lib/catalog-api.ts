import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { formatDotNetTimestamp } from '@his-next/shared-types';
import { authCenterUrl, baseApiUrl } from './env';
import { DepartmentSchema, type Department } from './catalog';
import { baseApiTypedRows } from './baseapi';

/**
 * Client BFF gọi BaseAPI 7001 lấy danh mục khoa — dot-118 #129, CHỈ ĐỌC.
 * Mẫu Sett admin-ops.ts (dot-79/dot-116), rút gọn chỉ phần khoa.
 *
 * Luồng xác thực (probe-gate dot-118, 2026-12-14: 10000, 18 dòng):
 * AuthCenter 8015 `POST /api/Auth/GetAppToken`
 * `{AppId:"His.NextJS", Data:"HIS.BaseAPI"}` → app-token JWT TTL 1h.
 * Token CHỈ giữ trong bộ nhớ server (cache theo `exp`), KHÔNG ghi
 * file/log, KHÔNG trả ra browser. Envelope BaseAPI cho endpoint danh
 * mục: `{AppId:"His.NextJS", Timestamp ISO8601, OrganizeId}` — KHÔNG
 * bọc `Data` (bài học L14-1: Data:{} → 40004).
 *
 * GIỚI HẠN THẬT: vendor trả TOÀN BỘ khoa zt=1 mọi tổ chức (18 dòng =
 * 17 org demo + 1 org khác, service bỏ qua OrganizeId) nên BFF phải
 * tự lọc theo org của user (lib/catalog.ts `filterByOrg`).
 */

export const CATALOG_APP_ID = 'His.NextJS';
export const BASE_API_LICENSE = 'HIS.BaseAPI';

let _authClient: ApiClient | null = null;
function authClient(): ApiClient {
  _authClient ??= new ApiClient({ baseUrl: authCenterUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _authClient;
}

let _baseClient: ApiClient | null = null;
function baseClient(): ApiClient {
  _baseClient ??= new ApiClient({ baseUrl: baseApiUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _baseClient;
}

/** Đọc `exp` (giây epoch) từ payload JWT — chỉ đọc hạn để xin lại, KHÔNG verify chữ ký. */
export function decodeJwtExp(token: string): number | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3 || !parts[1]) return null;
    const payload = JSON.parse(
      Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'),
    ) as { exp?: unknown };
    return typeof payload.exp === 'number' ? payload.exp : null;
  } catch {
    return null;
  }
}

const AppTokenSchema = z.object({ Token: z.string().min(1) }).passthrough();

interface CachedAppToken {
  token: string;
  expiresAtMs: number;
}
let cachedAppToken: CachedAppToken | null = null;

/** App-token target HIS.BaseAPI; tự xin lại khi hết hạn (theo `exp`, xin lại trước 60s). */
export async function getBaseAppToken(): Promise<string> {
  if (cachedAppToken && cachedAppToken.expiresAtMs - Date.now() > 60_000) return cachedAppToken.token;
  const res = await authClient().post(
    '/api/Auth/GetAppToken',
    { AppId: CATALOG_APP_ID, Data: BASE_API_LICENSE },
    AppTokenSchema,
  );
  const exp = decodeJwtExp(res.Token);
  cachedAppToken = { token: res.Token, expiresAtMs: exp ? exp * 1000 : Date.now() + 60_000 };
  return res.Token;
}

/** Envelope BaseAPI cho endpoint danh mục khoa (probe đã verify, không Data). */
export function catalogEnvelope(organizeId: string) {
  return { AppId: CATALOG_APP_ID, Timestamp: formatDotNetTimestamp(), OrganizeId: organizeId };
}

/** Khoa/phòng — GetsysDepartList qua BaseAPI bằng app-token (chưa lọc org). */
export async function getDepartList(organizeId: string): Promise<Department[]> {
  const token = await getBaseAppToken();
  // dot-2290 (partial-fix242): spec .NET trực tiếp — OrgServiceController
  // .GetsysDepartList (HIS.BaseAPI/Controllers/OrgServiceController.cs:75-82)
  // OrganizeId trắng → FAIL, còn lại SUCCESS Data=List<SysDepartmentEntity>
  // từ SysDepartmentDmnService.GetList (SysDepartmentDmnService.cs:22-25)
  // → FindAllWithAttr (SugarRepository.cs:466-468, ToListAsync) luôn List,
  // rỗng thật là [], KHÔNG có nhánh Data=null+SUCCESS (khác menu
  // BaseApiMenuRowsSchema nullable→[] giữ nguyên ở baseapi.ts). Bỏ
  // nullable/fallback-rỗng cũ: Data null/thiếu/không mảng/dòng rác kèm
  // SUCCESS là lệch spec → lỗi tường minh (route danh-muc/khoa 502) thay
  // danh sách khoa rỗng giả; [] rỗng thật, lọc org, FAIL/401 giữ nguyên.
  // Field-level siết tiếp ở dot-2299 (partial-fix251, xem
  // DepartmentSchema trong catalog.ts) — dòng {} nay fail-closed.
  // dot-2075/2084: schema transform input unknown — T là OUTPUT (post dot-2081), không cast.
  return baseClient().post<Department[]>(
    '/api/organize/GetsysDepartList',
    catalogEnvelope(organizeId),
    baseApiTypedRows(DepartmentSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
}
