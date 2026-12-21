import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { formatDotNetTimestamp } from '@his-next/shared-types';
import { authCenterUrl, baseApiUrl, settApiUrl } from './env';
import { baseApiTypedRows } from './baseapi';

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

// ---------------------------------------------------------------------------
// Schemas — khớp đúng field response thật đã probe (mọi field nullable/optional,
// `.passthrough()`; vendor có thể trả null ở bất kỳ cột nào).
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
// dot-2075: chỉ số hữu hạn thật giữ nguyên — Infinity/NaN từng lọt
// thành giá/tỉ lệ/điểm giả (JSON hóa null lặng lẽ), chuỗi/bool/
// object/mảng từng ném vỡ cả danh sách. Sai kiểu thành null.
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

/** 1 khu bệnh — GetsysPatiAreaList, 3 dòng probe. */
export const PatiAreaSchema = z
  .object({
    bqId: optNum,
    bqCode: optStr,
    bqmc: optStr,
    organizeId: optStr,
    py: optStr,
    zt: looseStr,
  })
  .passthrough();
export type PatiArea = z.infer<typeof PatiAreaSchema>;

/** 1 quan hệ khoa–khu — GetsysWardDeptRelation, 4 dòng probe. */
export const WardDeptRelationSchema = z
  .object({
    ks: optStr,
    ksmc: optStr,
    kspy: optStr,
    bq: optStr,
    bqmc: optStr,
    bqpy: optStr,
  })
  .passthrough();
export type WardDeptRelation = z.infer<typeof WardDeptRelationSchema>;

/** 1 BN nội trú — InHosPatientQuery, 1 dòng probe (zyh 01000). */
export const InHosPatientRowSchema = z
  .object({
    zyh: optStr,
    xm: optStr,
    xb: optStr,
    zybz: optStr,
    brxzmc: optStr,
    kh: optStr,
    nl: optStr,
    cw: optStr,
    ryrq: optStr,
    cyrq: optStr,
    bqmc: optStr,
    zyts: optNum,
  })
  .passthrough();
export type InHosPatientRow = z.infer<typeof InHosPatientRowSchema>;

/** Khu bệnh — GetsysPatiAreaList qua BaseAPI bằng app-token. */
export async function getPatiAreas(organizeId: string): Promise<PatiArea[]> {
  const token = await getAppToken();
  // dot-2075/2084: schema transform input unknown — T là OUTPUT (post dot-2081), không cast.
  const rows = await baseClient().post<PatiArea[] | null>(
    '/api/organize/GetsysPatiAreaList',
    wardBedEnvelope(organizeId),
    baseApiTypedRows(PatiAreaSchema).nullable(),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return rows ?? [];
}

/** Quan hệ khoa–khu — GetsysWardDeptRelation qua BaseAPI bằng app-token. */
export async function getWardDeptRelations(organizeId: string): Promise<WardDeptRelation[]> {
  const token = await getAppToken();
  const rows = await baseClient().post<WardDeptRelation[] | null>(
    '/api/organize/GetsysWardDeptRelation',
    wardBedEnvelope(organizeId),
    baseApiTypedRows(WardDeptRelationSchema).nullable(),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return rows ?? [];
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
  return z.array(InHosPatientRowSchema).parse(env.data ?? []);
}

// ---------------------------------------------------------------------------
// Hàm thuần (unit-test được): join BN → khu, ô giường đang có BN.
// 5 trạng thái giường chuẩn: chỉ "occupied" (Đang có BN) có dữ liệu thật;
// Trống / Đã gán / Đang dọn / Khóa–Bảo trì KHÔNG có endpoint đọc nên không
// tạo ô giường giả cho các trạng thái đó.
// ---------------------------------------------------------------------------

export const BED_STATUSES = [
  { key: 'occupied', label: 'Đang có BN', hasData: true },
  { key: 'empty', label: 'Trống', hasData: false },
  { key: 'assigned', label: 'Đã gán', hasData: false },
  { key: 'cleaning', label: 'Đang dọn', hasData: false },
  { key: 'locked', label: 'Khóa / Bảo trì', hasData: false },
] as const;
export type BedStatusKey = (typeof BED_STATUSES)[number]['key'];

export interface BedCell {
  zyh: string;
  cw: string;
  xm: string | null;
  bqmc: string | null;
  status: 'occupied';
}

/** Đếm BN (giường đang có BN) theo khu — join theo tên khu `bqmc` (BN không có `bqCode`).
 * dot-1932: widget khu map areas nguyen van nen khu trung/dem trang
 * thanh widget trung dem lai cung so BN, khu ma trang thanh widget
 * gia khong chon duoc o dropdown (dot-1924 da bo khoi dropdown).
 * Dedupe theo bqCode da trim giu khu dau (nhu dropdown +
 * patientsInArea find dau), bo ma trang, bqCode tra ve da trim,
 * khong gop hoa/thuong. */
export function countPatientsByArea(
  patients: InHosPatientRow[],
  areas: PatiArea[],
): { area: PatiArea; count: number }[] {
  const byName = new Map<string, number>();
  for (const p of patients) {
    const name = (p.bqmc ?? '').trim();
    if (name) byName.set(name, (byName.get(name) ?? 0) + 1);
  }
  const seen = new Set<string>();
  const out: { area: PatiArea; count: number }[] = [];
  for (const area of areas) {
    const code = (area.bqCode ?? '').trim();
    if (!code || seen.has(code)) continue;
    seen.add(code);
    out.push({
      area: { ...area, bqCode: code, bqmc: area.bqmc?.trim() ? area.bqmc.trim() : area.bqmc },
      count: byName.get((area.bqmc ?? '').trim()) ?? 0,
    });
  }
  return out;
}

/** dot-1934: bang quan he khu-theo-khoa map relations nguyen van
 * nen dong trung/dem trang thanh dong trung gia, ma trang hien o
 * trong (?? chi bat null) va dem dong gom ca dong gia. Trim ma
 * khoa/khu + ten hai dau, bo dong thieu ma khoa hoac ma khu
 * (quan he can ca hai dau, nhu dropdown/widget bo ma trang),
 * dedupe theo cap ma da trim giu dong dau, ten trang -> null de
 * hien —, khong gop hoa/thuong ma khoa/khu. */
export function dedupeWardDeptRelations(relations: WardDeptRelation[]): WardDeptRelation[] {
  const seen = new Set<string>();
  const out: WardDeptRelation[] = [];
  for (const r of relations) {
    const ks = (r.ks ?? '').trim();
    const bq = (r.bq ?? '').trim();
    if (!ks || !bq) continue;
    const key = `${ks}\u0000${bq}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      ...r,
      ks,
      ksmc: r.ksmc?.trim() ? r.ksmc.trim() : null,
      bq,
      bqmc: r.bqmc?.trim() ? r.bqmc.trim() : null,
    });
  }
  return out;
}

/** BN nội trú của 1 khu (theo tên khu); `areaCode=null` = tất cả các khu. */
export function patientsInArea(
  patients: InHosPatientRow[],
  areas: PatiArea[],
  areaCode: string | null,
): InHosPatientRow[] {
  if (areaCode === null) return patients;
  // dot-1924: ma khu dem trang hai phia; ma trang khong phai "tat ca khu".
  const want = areaCode.trim();
  if (!want) return [];
  const area = areas.find((a) => (a.bqCode ?? '').trim() === want);
  if (!area) return [];
  const name = (area.bqmc ?? '').trim();
  return patients.filter((p) => (p.bqmc ?? '').trim() === name);
}

/** Ô giường ĐANG CÓ BN của 1 khu (xếp theo số giường); `areaCode=null` = tất cả các khu. */
export function bedCellsForArea(
  patients: InHosPatientRow[],
  areas: PatiArea[],
  areaCode: string | null,
): BedCell[] {
  return patientsInArea(patients, areas, areaCode)
    .filter((p) => (p.cw ?? '').trim() !== '' && (p.zyh ?? '').trim() !== '')
    .map((p) => ({
      // dot-1962: zyh/xm/bqmc dem-trang: key/selectedZyh lech
      // ma BN da trim, ten trang dem hien o trong thay vi —.
      zyh: (p.zyh ?? '').trim(),
      cw: (p.cw ?? '').trim(),
      xm: p.xm?.trim() ? p.xm.trim() : null,
      bqmc: p.bqmc?.trim() ? p.bqmc.trim() : null,
      status: 'occupied' as const,
    }))
    .sort((a, b) => a.cw.localeCompare(b.cw, 'vi', { numeric: true }));
}
