import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { formatDotNetTimestamp } from '@his-next/shared-types';
import { authCenterUrl, baseApiUrl } from './env';
import { pickOrganizeId } from './catalog';
import { baseApiTypedRows } from './baseapi';

/**
 * Client BFF cho danh mục khoa/khu bệnh — dot-79 (#77, portal Sett), CHỈ ĐỌC.
 *
 * Luồng xác thực (đã verify bằng probe-gate 2026-12-13 ~07:55 ICT,
 * `tmp-dot79-probe/probe-results-2.json` + `probe-results-3.json`):
 * - GetsysDepartList / GetsysPatiAreaList / GetsysWardDeptRelation: BaseAPI
 *   7001 bằng **app-token** AuthCenter 8015 `POST /api/Auth/GetAppToken`
 *   `{AppId:"His.NextJS", Data:"HIS.BaseAPI"}` → JWT, TTL 1h.
 *   Token CHỈ giữ trong bộ nhớ (cache in-memory theo `exp`),
 *   KHÔNG ghi file/log/commit, KHÔNG trả ra browser.
 *   KHÔNG cần JWT user, KHÔNG cần login để gọi upstream; BFF route
 *   vẫn yêu cầu session như các trang khác.
 * - Envelope BaseAPI cho endpoint danh mục: `{AppId:"His.NextJS",
 *   Timestamp ISO8601, OrganizeId}` (mẫu `ward-bed.ts` dot-78 — KHÔNG
 *   bọc `Data`, đã probe 18 khoa / 3 khu / 4 quan hệ).
 *
 * GIỚI HẠN THẬT (đọc code vendor + probe, KHÔNG bịa):
 * - GetsysWardDeptRelation chỉ nhận OrganizeId, KHÔNG lọc theo DeptId
 *   (bug vendor: `GetWardbyDept(OrganizeId, null, null)` — dot-78).
 * - 1 khu có thể gắn với NHIỀU khoa (demo: khu 00000012 "Khu 1 Khoa Noi"
 *   gắn cả KS01 Khoa Noi lẫn KS09 Khoa Noi tru tong hop) — BN nội trú ở
 *   khu đó được đếm ở cả 2 widget khoa, UI ghi rõ (xem admin-ops-dashboard.ts).
 * - KHÔNG có endpoint đọc tổng số giường / trạng thái giường (xem
 *   blocked.ts `bed-occupancy-pct`) nên không tính % lấp đầy.
 */

export const ADMIN_OPS_APP_ID = 'His.NextJS';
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
    // dot-1633: exp=1e999 parse thành Infinity -> cache token vô hạn,
    // không bao giờ xin lại sau khi token thật hết hạn; exp âm/0 cũng
    // không phải hạn thật. Chỉ số hữu hạn >0 mới là exp.
    const exp = (payload as { exp?: unknown } | null)?.exp;
    return typeof exp === 'number' && Number.isFinite(exp) && exp > 0 ? exp : null;
  } catch {
    return null;
  }
}

// dot-1764: allowlist `.strip()` như users dot-1754 — chỉ Token được
// dùng, field lạ vendor trả thêm không giữ trong bộ nhớ server/BFF.
const AppTokenSchema = z.object({ Token: z.string().min(1) }).strip();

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
    { AppId: ADMIN_OPS_APP_ID, Data: BASE_API_LICENSE },
    AppTokenSchema,
  );
  // dot-1637: Token toàn khoảng trắng qua min(1) rồi cache/gửi Bearer
  // trắng; token thật có khoảng trắng quanh phải trim như hosp dot-1633.
  const token = res.Token.trim();
  if (!token) throw new Error('API gốc cấp mã truy cập không hợp lệ');
  const exp = decodeJwtExp(token);
  cachedAppToken = { token, expiresAtMs: exp ? exp * 1000 : Date.now() + 60_000 };
  return token;
}

/** Envelope BaseAPI cho endpoint danh mục khoa/khu (probe đã verify). */
export function adminOpsEnvelope(organizeId: string) {
  return { AppId: ADMIN_OPS_APP_ID, Timestamp: formatDotNetTimestamp(), OrganizeId: pickOrganizeId(organizeId) };
}

// ---------------------------------------------------------------------------
// Schemas — khớp đúng field response thật đã probe (mọi field nullable/optional;
// vendor có thể trả null ở bất kỳ cột nào). dot-1764: `.strip()` allowlist
// thay `.passthrough()` — consumer (DepartmentCatalog/AdminOps/filterByOrg)
// chỉ đọc đúng field đã khai, field lạ/nhạy cảm vendor trả thêm không lọt
// về browser qua BFF danh-muc/khoa|khu-benh|khu-theo-khoa.
// ---------------------------------------------------------------------------

// dot-2075: zt/yjbz vô hướng giữ nguyên (chuỗi/số hữu hạn/bool .NET
// thật — fixture yjbz bool, zt '1'/1/bool), nhưng Infinity/NaN từng
// hiện thô và object/mảng ném vỡ cả danh sách; sai kiểu thành null.
const looseStr = z
  .unknown()
  .optional()
  .transform(
    (v): string | number | boolean | null | undefined =>
      v === undefined ||
      v === null ||
      typeof v === 'string' ||
      typeof v === 'boolean' ||
      (typeof v === 'number' && Number.isFinite(v))
        ? (v as string | number | boolean | null | undefined)
        : null,
  );
// dot-2075: px/code/zxks/zlks/mzzybz/iscz/pzbz/brxz/xjzffs không
// phải cờ zt/yjbz — bool ở đây là sai kiểu, từng qua schema thành
// thứ tự/mã giả; chỉ chuỗi|số hữu hạn giữ nguyên kiểu, còn lại null
// (tiền lệ EMR dot-2074 px/zxks).
const looseCode = z
  .unknown()
  .optional()
  .transform((v): string | number | null | undefined =>
    v === null || v === undefined || typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
      ? (v as string | number | null | undefined)
      : null,
  );
// dot-2075 (mẫu dot-2073/2074): chỉ chuỗi thật (nguyên văn) + số hữu
// hạn mới thành chuỗi — bool/Infinity/NaN từng thành mã/tên giả
// ('true'/'Infinity'), object/mảng từng ném vỡ cả danh sách vì 1 dòng.
// Sai kiểu thành null (thiếu), null/thiếu giữ nguyên.
const optStr = z
  .unknown()
  .optional()
  .transform((v): string | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
        ? String(v)
        : null,
  );

// dot-2076: bqId chỉ số hữu hạn thật — chuỗi/bool/object từng ném vỡ
// cả danh sách khu, Infinity đã bị .finite() chặn nhưng vẫn throw.
const optNum = z
  .unknown()
  .optional()
  .transform((v): number | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'number' && Number.isFinite(v)
        ? v
        : null,
  );

/** 1 khoa/phòng — GetsysDepartList, 18 dòng zt=1 đã probe (KS01 Khoa Noi…). */
export const DepartmentSchema = z
  .object({
    id: optStr,
    code: optStr,
    name: optStr,
    organizeId: optStr,
    topOrganizeId: optStr,
    parentId: optStr,
    py: optStr,
    zt: looseStr,
    // Field hiển thị danh mục khoa (dot-116 #128, probe 14e): mã BHYT,
    // khoa thực hiện/điều trị, ngoại-nội trú, khoa cấp cứu.
    ybksbm: optStr,
    zxks: looseCode,
    zlks: looseCode,
    mzzybz: looseCode,
    yjbz: looseStr,
  })
  .strip();
export type Department = z.infer<typeof DepartmentSchema>;

/** 1 khu bệnh — GetsysPatiAreaList, 3 dòng đã probe (dot-78). */
export const PatiAreaSchema = z
  .object({
    bqId: optNum,
    bqCode: optStr,
    bqmc: optStr,
    organizeId: optStr,
    py: optStr,
    zt: looseStr,
  })
  .strip();
export type PatiArea = z.infer<typeof PatiAreaSchema>;

/** 1 quan hệ khoa–khu — GetsysWardDeptRelation, 4 dòng đã probe (dot-78). */
export const WardDeptRelationSchema = z
  .object({
    ks: optStr,
    ksmc: optStr,
    kspy: optStr,
    bq: optStr,
    bqmc: optStr,
    bqpy: optStr,
  })
  .strip();
export type WardDeptRelation = z.infer<typeof WardDeptRelationSchema>;

// dot-2293 (partial-fix245, đóng residual verify283/284; mẫu
// web-base-hosp dot-2198 requireWardBedRows + web-base-web
// dot-2282 cùng 3 endpoint): spec .NET trực tiếp
// OrgServiceController.cs — GetsysDepartList cs:74-83,
// GetsysPatiAreaList cs:90-98, GetsysWardDeptRelation cs:154-162:
// OrganizeId trắng → FAIL (ApiClient ném theo code), còn lại
// SUCCESS vô điều kiện với Data = List service, KHÔNG nhánh
// SUCCESS+Data null (khác menu SystemController.cs:52 null là
// rỗng thật — không chạm ở đây). Service luôn List, 0 dòng là []:
// SysDepartmentDmnService.cs:22-25 GetList = FindAllWithAttr
// (SugarRepository.cs:466-469 Queryable.ToListAsync);
// SysWardDmnService.cs:17-21 GetbqList = GetByWhereWithAttr
// (SugarRepository.cs:497-500 ToListAsync); SysWardDmnService.cs:
// 29,44-48 GetWardbyDept = GetListBySqlQuery (SugarRepository.cs:
// 571-579 SqlQueryAsync). Trước đây .nullable() + `rows ?? []`
// nuốt SUCCESS Data=null (lệch spec) thành danh mục rỗng giả,
// BFF danh-muc/khoa|khu-benh|khu-theo-khoa trả 200 total=0 thay
// vì 502. BusResultSchema bọc data .nullable().optional() ở tầng
// envelope nên bỏ .nullable() chưa đủ: SUCCESS+null vẫn lọt qua
// ApiClient thành null đội lốt T[] — guard dưới chặn tường minh.
// [] rỗng thật giữ nguyên. Không siết field-level (optStr/optNum/
// looseStr/looseCode giữ nguyên, cần probe dữ liệu thật).
export function requireAdminOpsRows<T>(rows: T[] | null | undefined, kind: string): T[] {
  if (!Array.isArray(rows)) {
    throw new Error(`Dữ liệu ${kind} không hợp lệ: SUCCESS phải trả danh sách (rỗng thật là [])`);
  }
  return rows;
}

/** Khoa/phòng — GetsysDepartList qua BaseAPI bằng app-token. */
export async function getDepartList(organizeId: string): Promise<Department[]> {
  const token = await getAppToken();
  // dot-2075/2084: schema transform input unknown — T là OUTPUT (post dot-2081), không cast.
  const rows = await baseClient().post<Department[]>(
    '/api/organize/GetsysDepartList',
    adminOpsEnvelope(organizeId),
    baseApiTypedRows(DepartmentSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return requireAdminOpsRows(rows, 'khoa/phòng');
}

/** Khu bệnh — GetsysPatiAreaList qua BaseAPI bằng app-token. */
export async function getPatiAreas(organizeId: string): Promise<PatiArea[]> {
  const token = await getAppToken();
  const rows = await baseClient().post<PatiArea[]>(
    '/api/organize/GetsysPatiAreaList',
    adminOpsEnvelope(organizeId),
    baseApiTypedRows(PatiAreaSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return requireAdminOpsRows(rows, 'khu bệnh');
}

/** Quan hệ khoa–khu — GetsysWardDeptRelation qua BaseAPI bằng app-token. */
export async function getWardDeptRelations(organizeId: string): Promise<WardDeptRelation[]> {
  const token = await getAppToken();
  const rows = await baseClient().post<WardDeptRelation[]>(
    '/api/organize/GetsysWardDeptRelation',
    adminOpsEnvelope(organizeId),
    baseApiTypedRows(WardDeptRelationSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return requireAdminOpsRows(rows, 'quan hệ khoa–khu');
}
