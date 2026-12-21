import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { formatDotNetTimestamp } from '@his-next/shared-types';
import type { OperatorModel } from '@his-next/shared-types';
import { baseApi, baseApiTypedRows } from './baseapi';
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

/** 1 mục từ điển — probe: {name:"Tap doan", code:"001", zt:"1"}. */
export const SysItemDetailSchema = z
  .object({ name: optStr, code: looseCode, zt: looseStr })
  .passthrough();
export type SysItemDetail = z.infer<typeof SysItemDetailSchema>;

/**
 * 1 loại từ điển — GetItemDetailsList, 72 dòng probe (vd `OrganizeType` 7 mục,
 * `XT_YP_TSSX` 5 mục, `DoctorTitle` 9 mục). `type` là mã hệ thống, hiển thị
 * nguyên văn (probe có cả type trailing-space như `YB_DLBM ` — không trim,
 * tránh lệch khóa hệ thống).
 */
// dot-2291 (partial-fix243, verify283): items bắt buộc là mảng —
// SysConfigDmnService.GetItemDetailsList (Newtouch.HIS.Center/
// NewtouchHIS.Base.DomainService/SysManage/SysConfigDmnService.cs:
// 256-275) dựng Items = (from t in itemdetaildata ...).ToList()
// cho MỌI nhóm rồi Adapt<List<SysItemExtendVO>>; nhóm 0 mục là []
// thật, không bao giờ null/thiếu (kiểu Items List<...>? ở
// SysItemDetailVO.cs:15 chỉ là khai báo nullable, service luôn
// gán List). items null/thiếu/không mảng kèm SUCCESS là lệch
// spec → fail-closed thay nhóm rỗng giả. Field mục (name/code/zt)
// nullable/guard dot-2075 giữ nguyên.
export const SysItemGroupSchema = z
  .object({
    type: z.string(),
    items: baseApiTypedRows(SysItemDetailSchema),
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
  // dot-2291 (partial-fix243, verify283; mẫu web-base-web
  // dot-2282/web-cis dot-2289/web-mrms dot-2290): spec .NET trực
  // tiếp — SystemController.GetItemDetailsListAsync (Newtouch.HIS.
  // SSO/HIS.BaseAPI/Controllers/SystemController.cs:99-106)
  // OrganizeId trắng → FAIL, còn lại SUCCESS Data = list
  // BusResult<List<SysItemExtendVO>> từ SysConfigDmnService.cs:
  // 256-275 (.ToList().Adapt<List<...>>() luôn List, rỗng thật
  // []). KHÔNG có nhánh Data=null+SUCCESS như menu. Bỏ nullable/
  // fallback-rỗng cũ: Data null/thiếu/không mảng/dòng rác kèm
  // SUCCESS là lệch spec → lỗi tường minh (route /api/tu-dien
  // 502) thay từ điển rỗng giả; envelope BusResultSchema bọc
  // data nullable nên kiểm null tường minh sau post. [] rỗng
  // thật, FAIL/401 giữ nguyên.
  // dot-2075/2084: schema transform input unknown — T là OUTPUT (post dot-2081), không cast.
  const rows = await baseApi().post<SysItemGroup[]>(
    '/api/system/GetItemDetailsList',
    catalogEnvelope(organizeId),
    baseApiTypedRows(SysItemGroupSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!rows) throw new Error('Dữ liệu từ điển trả về không đúng định dạng');
  return rows;
}
