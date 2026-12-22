import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { formatDotNetTimestamp } from '@his-next/shared-types';
import { authCenterUrl, baseApiUrl, settApiUrl } from './env';
import { baseApiTypedRows } from './baseapi';
import {
  wardBedOptStr as optStr,
  InHosPatientRowSchema,
  PatiAreaSchema,
  WardDeptRelationSchema,
  type InHosPatientRow,
  type PatiArea,
  type WardDeptRelation,
} from './ward-bed-shared';

// dot-2122: types/schema/hàm thuần nằm ở ward-bed-shared.ts (client-safe,
// không node:crypto) để WardBedClient không kéo server code vào client
// bundle. Re-export giữ nguyên API cho BFF route + test server cũ.
export {
  BED_STATUSES,
  bedCellsForArea,
  countPatientsByArea,
  dedupeWardDeptRelations,
  patientsInArea,
  InHosPatientRowSchema,
  PatiAreaSchema,
  WardDeptRelationSchema,
  type BedCell,
  type BedStatusKey,
  type InHosPatientRow,
  type PatiArea,
  type WardDeptRelation,
} from './ward-bed-shared';

/**
 * Client BFF cho sơ đồ giường — dot-78 (#78, portal Base HOSP), CHỈ ĐỌC.
 *
 * Luồng xác thực (đã verify bằng probe-gate 2026-12-13 ~07:30 ICT,
 * `tmp-dot78-probe/probe-results.json`):
 * - Khu bệnh + quan hệ khoa–khu: BaseAPI 7001
 *   `POST api/organize/GetsysPatiAreaList` / `GetsysWardDeptRelation`
 *   bằng **app-token** AuthCenter 8015 `POST /api/Auth/GetAppToken`
 *   `{AppId:"His.NextJS", Data:"HIS.BaseAPI"}` → JWT, TTL 1h.
 *   Token CHỈ giữ trong bộ nhớ (cache in-memory theo `exp`),
 *   KHÔNG ghi file/log/commit, KHÔNG trả ra browser.
 *   KHÔNG cần JWT user, KHÔNG cần login để gọi upstream; BFF route
 *   vẫn yêu cầu session như các trang dot-60/62.
 * - BN nội trú + giường đang dùng: Sett.API 7002
 *   `POST api/PatientAnon/InHosPatientQuery` — tokenless, envelope
 *   `{AppId:"Sett", OrganizeId, methodcode:"InHosPatientQuery", paradata:{}}`
 *   (mẫu `apps/web-sett/src/lib/settapi.ts` `getInHosPatientQuery`, port
 *   sang web-base-hosp, KHÔNG import chéo app).
 *
 * GIỚI HẠN THẬT (đọc code vendor + probe, KHÔNG bịa):
 * - KHÔNG có endpoint đọc trạng thái giường / tổng số giường:
 *   HOSP.API `WardController` chỉ có `POST UpdateBedOccupy` (GHI);
 *   BaseAPI không có endpoint đọc giường nào; `ISysWardBedRepo` chỉ có
 *   ghi (`SubmitForm`/`DeleteForm`/`UpdateOccupyByCode`). UI chỉ hiện
 *   "giường đang có BN" đếm từ `InHosPatientQuery`, KHÔNG hiện tổng số,
 *   KHÔNG tính % chiếm (không có mẫu số).
 * - `GetsysWardDeptRelation` chỉ nhận OrganizeId, KHÔNG lọc theo DeptId
 *   (bug vendor đã xác nhận bằng code: `GetWardbyDept(OrganizeId, null, null)`).
 * - Mâu thuẫn demo (ghi rõ, không suy diễn): `InHosPatientQuery` trả 1 BN
 *   ở giường `01` / khu `00000012`, nhưng `xt_cw.sfzy=1` = 0 ở mọi khu;
 *   BN duy nhất có `cyrq` = `2024-10-24` (đã có ngày xuất viện) và `zybz`
 *   = `3` (ý nghĩa chưa xác minh).
 * - `InHosPatientQuery` chỉ trả `bqmc` (tên khu), KHÔNG trả `bqCode` nên
 *   BFF join BN → khu theo tên khu (`bqmc`), không theo mã.
 */

export const WARD_BED_APP_ID = 'His.NextJS';
export const BASE_API_LICENSE = 'HIS.BaseAPI';
export const SETT_APP_ID = 'Sett';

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
export async function getAppToken(): Promise<string> {
  if (cachedAppToken && cachedAppToken.expiresAtMs - Date.now() > 60_000) return cachedAppToken.token;
  const res = await authClient().post(
    '/api/Auth/GetAppToken',
    { AppId: WARD_BED_APP_ID, Data: BASE_API_LICENSE },
    AppTokenSchema,
  );
  const exp = decodeJwtExp(res.Token);
  cachedAppToken = { token: res.Token, expiresAtMs: exp ? exp * 1000 : Date.now() + 60_000 };
  return res.Token;
}

/** Envelope BaseAPI cho endpoint danh mục khu bệnh (probe đã verify). */
export function wardBedEnvelope(organizeId: string) {
  return { AppId: WARD_BED_APP_ID, Timestamp: formatDotNetTimestamp(), OrganizeId: organizeId };
}


// dot-2198 (partial-fix151, verify191): GetsysPatiAreaList +
// GetsysWardDeptRelation không có nhánh null hợp lệ ở SUCCESS.
// OrgServiceController.cs:91-98,155-162: OrganizeId trống → FAIL
// 40004 (Data null, ApiClient ném theo code); còn lại SUCCESS với
// Data = List từ SysWardDmnService.GetbqList (GetByWhereWithAttr →
// SqlSugar ToListAsync, SugarRepository.cs:497-500) /
// GetWardbyDept (GetListBySqlQuery → SqlQueryAsync,
// SugarRepository.cs:571-580) — 0 dòng là [], không bao giờ null.
// Trước đây .nullable() + `rows ?? []` nuốt SUCCESS Data=null
// (payload lệch spec) thành rỗng giả, BFF trả 200 total=0/
// found:false thay vì 502. BusResultSchema bọc data
// .nullable().optional() ở tầng envelope nên bỏ .nullable() ở
// schema chưa đủ: SUCCESS+null vẫn lọt qua ApiClient thành null
// đội lốt T[] — guard dưới đây chặn tường minh. [] rỗng thật giữ.
export function requireWardBedRows<T>(rows: T[] | null | undefined, kind: string): T[] {
  if (!Array.isArray(rows)) {
    throw new Error(`Dữ liệu ${kind} không hợp lệ: SUCCESS phải trả danh sách (rỗng thật là [])`);
  }
  return rows;
}

/** Khu bệnh — GetsysPatiAreaList qua BaseAPI bằng app-token. */
export async function getPatiAreas(organizeId: string): Promise<PatiArea[]> {
  const token = await getAppToken();
  // dot-2075/2084: schema transform input unknown — T là OUTPUT (post dot-2081), không cast.
  const rows = await baseClient().post<PatiArea[]>(
    '/api/organize/GetsysPatiAreaList',
    wardBedEnvelope(organizeId),
    baseApiTypedRows(PatiAreaSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return requireWardBedRows(rows, 'khu bệnh');
}

/** Quan hệ khoa–khu — GetsysWardDeptRelation qua BaseAPI bằng app-token. */
export async function getWardDeptRelations(organizeId: string): Promise<WardDeptRelation[]> {
  const token = await getAppToken();
  const rows = await baseClient().post<WardDeptRelation[]>(
    '/api/organize/GetsysWardDeptRelation',
    wardBedEnvelope(organizeId),
    baseApiTypedRows(WardDeptRelationSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return requireWardBedRows(rows, 'quan hệ khoa–khu');
}

// ---------------------------------------------------------------------------
// Sett.API tokenless — port mẫu web-sett/src/lib/settapi.ts (không import chéo app).
// Envelope Sett.API: {code, msg, data, sub_code, sub_msg} — code 10000 = OK,
// 40004 = không tìm thấy / thiếu tham số (kết quả đúng, không phải lỗi kết nối).
// ---------------------------------------------------------------------------

export const SettApiCode = { OK: 10000, NOT_FOUND: 40004, ERROR: 20000 } as const;

const SettResponseSchema = z.object({
  // dot-2076: code nguyên như settapi dot-1637 (Infinity/lẻ fail-closed),
  // msg/sub_* sai kiểu -> null thay vì ném vỡ envelope BN nội trú.
  code: z.number().int(),
  msg: optStr,
  data: z.unknown().nullable().optional(),
  sub_code: optStr,
  sub_msg: optStr,
});

export class SettApiError extends Error {
  constructor(
    public code: number,
    message: string,
  ) {
    super(message);
    this.name = 'SettApiError';
  }
}

/** Toàn bộ BN nội trú — POST api/PatientAnon/InHosPatientQuery (paradata rỗng). */
export async function getInHosPatients(organizeId: string): Promise<InHosPatientRow[]> {
  let res: Response;
  try {
    res = await fetch(`${settApiUrl()}/api/PatientAnon/InHosPatientQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        AppId: SETT_APP_ID,
        OrganizeId: organizeId,
        methodcode: 'InHosPatientQuery',
        paradata: {},
      }),
      signal: AbortSignal.timeout(30000),
    });
  } catch {
    throw new SettApiError(0, 'Không kết nối được Sett.API (mất kết nối hoặc quá thời gian chờ), vui lòng thử lại');
  }
  if (!res.ok) throw new SettApiError(res.status, `Sett.API trả HTTP ${res.status}`);
  const env = SettResponseSchema.parse(await res.json());
  if (env.code !== SettApiCode.OK) {
    throw new SettApiError(env.code, typeof env.msg === 'string' && env.msg.trim() ? env.msg.trim() : `Sett.API trả mã ${env.code}`);
  }
  // dot-2389: PatientAnonService.InHosPatientQuery (cs:97-99) chi
  // Ok(rows) khi rows.Count > 0; 0 dong la Fail 40004 (route tra
  // rong trung thuc found:false). SUCCESS + data null/thieu/[]/
  // khong-mang la payload lech spec — truoc day `env.data ?? []`
  // nuot thanh rong gia 200 found:false, che loi upstream. Nem
  // SettApiError ERROR (khong phai 40004) de route tra 502.
  if (!Array.isArray(env.data) || env.data.length === 0) {
    throw new SettApiError(
      SettApiCode.ERROR,
      'Dữ liệu bệnh nhân nội trú không hợp lệ: SUCCESS phải trả danh sách không rỗng (0 dòng là mã 40004)',
    );
  }
  return z.array(InHosPatientRowSchema).parse(env.data);
}
