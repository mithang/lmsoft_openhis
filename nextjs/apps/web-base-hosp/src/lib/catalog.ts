import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiError } from '@his-next/api-client';
import { formatDotNetTimestamp } from '@his-next/shared-types';
import type { OperatorModel } from '@his-next/shared-types';
import { baseApi, baseApiTypedRows } from './baseapi';
import { getSession, SESSION_COOKIE } from './session';
import { getAppToken } from './ward-bed';

/**
 * Danh mục dùng chung chỉ-đọc — dot-112 (#124, Base HOSP), mở rộng dot-55 (#60).
 *
 * Port `web-base-web/src/lib/catalog.ts` (schema + lọc org + response chuẩn),
 * nhưng gọi BaseAPI bằng **app-token** AuthCenter 8015
 * (`ward-bed.ts getAppToken`, His.NextJS → HIS.BaseAPI, dot-78) thay vì
 * JWT user thật — HOSP chưa có `user-token.ts`, vòng này KHÔNG cần copy nó
 * (probe-gate dot-112: 13g + probe112.py PASS 5/5 bằng app-token, số dòng
 * khớp đúng probe user-token dot-55: 18/71/262/10/0).
 *
 * Nguồn field: `~/workspace/goals/openhis-local-runtime-and-role-screenshots/hidden_files/dot-112-probe/112-sample-rows.json`
 * (dòng thật probe sống 2026-12-13). Mọi schema đều lỏng (field optional +
 * `.passthrough()`): vendor có thể trả null ở bất kỳ cột nào, và `zt` lúc
 * là `"1"` (string) lúc là số — schema không được vỡ vì một field.
 *
 * Envelope gửi BaseAPI: `{AppId:"His.NextJS", Timestamp ISO8601, OrganizeId?, Data?}`.
 * KHÔNG để client tự truyền OrganizeId/UserId — chỉ lấy từ session
 * server-side (`operator.topOrganizeId`, đã verify = org demo 6d5752a7-…).
 *
 * LỆCH ĐÃ BIẾT (ghi rõ ở route, không bịa dữ liệu):
 * - GetsysDepartList trả TOÀN BỘ khoa zt=1 (17 org demo + 1 org khác) vì
 *   service bỏ qua OrganizeId → BFF PHẢI lọc bằng `filterByOrg`.
 * - GetStaffByDutyCode luôn trả rỗng (bug vendor: controller không truyền
 *   DutyCode; probe lại với Data="gatjys" vẫn 0 dòng).
 * - GetMenubyId FAIL 40004 (lệch DB UnionDb vs BaseDb) → KHÔNG build route.
 */

/** AppId BFF gọi BaseAPI — đúng body probe đã verify (khác AppId login của HOSP). */
export const CATALOG_APP_ID = 'His.NextJS';

/* ---- Kiểu lỏng dùng chung: string/number/bool đều chấp nhận, null OK ---- */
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
// dot-2076: bool .NET thật + cờ vendor 1/0 (số/chuỗi '1'/'0' — CIS
// dot-1652 locked/yjbz 1/0 từng vỡ cả danh sách) giữ semantics;
// 'true'/'false'/Infinity/NaN/số khác/object/mảng là rác -> null
// (không rõ) thay vì ném vỡ danh sách hay thành cờ giả trên hiển thị
// khóa tài khoản/khoa kỹ thuật/thuốc lẻ. null/thiếu giữ nguyên.
const optBool = z
  .unknown()
  .optional()
  .transform((v): boolean | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'boolean'
        ? v
        : v === 1 || (typeof v === 'string' && v.trim() === '1')
          ? true
          : v === 0 || (typeof v === 'string' && v.trim() === '0')
            ? false
            : null,
  );

/** Khoa — GetsysDepartList, 18 dòng probe (17 org demo + 1 org khác). */
export const DepartSchema = z
  .object({
    id: optStr,
    organizeId: optStr,
    topOrganizeId: optStr,
    parentId: optStr,
    name: optStr,
    code: optStr,
    py: optStr,
    mzzybz: optNum,
    yjbz: optBool,
    creatorCode: optStr,
    createTime: optStr,
    lastModifyTime: optStr,
    lastModifierCode: optStr,
    px: looseCode,
    zt: looseStr,
    zxks: looseCode,
    ybksbm: optStr,
    iscz: looseCode,
    ybksbm2: optStr,
    zlks: looseCode,
  })
  .passthrough();
export type Depart = z.infer<typeof DepartSchema>;

/** Dân tộc — GetsysNationList, 71 dòng. */
export const NationSchema = z
  .object({
    mzId: optNum,
    mzCode: optStr,
    mzmc: optStr,
    py: optStr,
    zt: looseStr,
    createTime: optStr,
    creatorCode: optStr,
    lastModifyTime: optStr,
    lastModifierCode: optStr,
  })
  .passthrough();
export type Nation = z.infer<typeof NationSchema>;

/** Quốc tịch — GetsysNationalityList, 262 dòng. */
export const NationalitySchema = z
  .object({
    gjId: optNum,
    gjCode: optStr,
    gjmc: optStr,
    py: optStr,
    zt: looseStr,
    createTime: optStr,
    creatorCode: optStr,
    lastModifyTime: optStr,
    lastModifierCode: optStr,
  })
  .passthrough();
export type Nationality = z.infer<typeof NationalitySchema>;

/** Chức vụ / nhân viên theo chức vụ — GetsysStaffDutyList, 10 dòng. */
export const StaffDutySchema = z
  .object({
    staffId: optStr,
    staffName: optStr,
    staffPY: optStr,
    staffGh: optStr,
    organizeId: optStr,
    dutyCode: optStr,
    dutyName: optStr,
    zt: looseStr,
    kflb: optStr,
  })
  .passthrough();
export type StaffDuty = z.infer<typeof StaffDutySchema>;

/** Bác sĩ theo chức vụ — GetStaffByDutyCode, LUÔN 0 dòng (bug vendor). */
export const DutyStaffSchema = z.object({}).passthrough();
export type DutyStaff = z.infer<typeof DutyStaffSchema>;

/* ---- Envelope + lọc org ---- */

/**
 * Envelope gửi BaseAPI cho endpoint danh mục — đúng body probe đã verify:
 * `{AppId:"His.NextJS", Timestamp ISO8601, OrganizeId?, Data?}`.
 * `OrganizeId` chỉ kèm khi endpoint yêu cầu (dan-toc/quoc-tich probe
 * KHÔNG gửi OrganizeId vì action không nhận request).
 */
export function catalogEnvelope(organizeId?: string | null, data?: unknown) {
  const body: Record<string, unknown> = {
    AppId: CATALOG_APP_ID,
    Timestamp: formatDotNetTimestamp(),
  };
  if (organizeId) body['OrganizeId'] = organizeId;
  if (data !== undefined) body['Data'] = data;
  return body;
}

/** OrganizeId gửi upstream = org của user trong session (topOrganizeId). */
export function resolveOrganizeId(operator: OperatorModel): string {
  return operator.organizeId ?? operator.topOrganizeId ?? '';
}

type OrgRow = Record<string, unknown>;

/**
 * Lọc danh mục theo org của user. GetsysDepartList trả toàn bộ khoa mọi org
 * (service bỏ qua OrganizeId) nên BFF phải tự lọc: giữ dòng có `organizeId`
 * hoặc `topOrganizeId` trùng org user (so sánh không phân biệt hoa/thường).
 * Dòng không có cả hai cột thì giữ lại (không đủ thông tin để loại).
 */
export function filterByOrg<T extends OrgRow>(rows: T[], organizeId: string): T[] {
  const want = organizeId.trim().toLowerCase();
  if (!want) return rows;
  return rows.filter((r) => {
    const org = typeof r['organizeId'] === 'string' ? r['organizeId'].trim().toLowerCase() : null;
    const top = typeof r['topOrganizeId'] === 'string' ? r['topOrganizeId'].trim().toLowerCase() : null;
    if (!org && !top) return true;
    return org === want || top === want;
  });
}

/* ---- Gọi BaseAPI kèm app-token ---- */

export interface CatalogCall {
  /** Đường dẫn BaseAPI, vd `api/organize/GetsysDepartList`. */
  path: string;
  /** Tên endpoint ghi vào `source.endpoint`, vd `GetsysDepartList`. */
  name: string;
  /** Có gửi OrganizeId top-level không (endpoint yêu cầu). */
  withOrganizeId: boolean;
}

// dot-2200 (partial-fix153, verify193): không endpoint catalog nào
// có nhánh null hợp lệ ở SUCCESS — đối chiếu từng endpoint .NET:
// - GetRegAppList (SystemController.cs:148-152): SUCCESS Data =
//   AppManageDmnService.GetRegAppList Adapt<List<AuthAppVO>> từ
//   GetByWhere list (AppManageDmnService.cs:29-33).
// - GetsysNationalityList/GetsysNationList (SystemController.cs:
//   115-130): SUCCESS Data = GetgjList/GetmzList qua
//   GetListBySqlQuery -> SqlQueryAsync (SysNationalityDmnService.
//   cs:14, SysNationDmnService.cs:14, SugarRepository.cs:571-580).
// - GetsysStaffDutyList/GetsysDepartList/GetStaffByDutyCode
//   (OrgServiceController.cs:59-83,123-131): OrganizeId trống ->
//   FAIL (ApiClient ném theo code); còn lại SUCCESS Data =
//   GetStaffDutyListByOrganizeId (GetByWhereWithAttr ->
//   ToListAsync, SysUserStaffDutyDmnService.cs:18-28,
//   SugarRepository.cs:497-500) / SysDepartmentDmnService.GetList
//   (FindAllWithAttr -> ToListAsync, cs:22-25,
//   SugarRepository.cs:466-468) / GetStaffByDutyCode
//   (GetListBySqlQuery -> SqlQueryAsync, cs:36-60; keyword null
//   vẫn 0 dòng [] theo probe vendor, không phải null).
// - GetItemDetailsList (SystemController.cs:99-107): OrganizeId
//   trống -> FAIL; còn lại SUCCESS Data =
//   SysConfigDmnService.GetItemDetailsList (cs:256-272) LINQ
//   .ToList().Adapt<List<SysItemExtendVO>>, mỗi Items là
//   (...).ToList() (0 mục = [], probe dot-127 có 10 loại 0 mục)
//   nên items null/thiếu cũng là lệch spec, không phải rỗng thật.
// Trước đây nullable + rows-fallback-rỗng (fetchCatalog/
// fetchSysItems) và items nullable/optional nuốt SUCCESS
// Data=null / items null-thiếu thành rỗng giả (BFF 200 total=0/
// itemCount thiếu). BusResultSchema bọc data nullable/optional ở
// tầng envelope nên bỏ nullable ở schema chưa đủ: SUCCESS+null
// vẫn lọt qua ApiClient thành null đội lốt T[] — guard dưới đây
// chặn tường minh (mẫu requireWardBedRows dot-2198). [] giữ.
export function requireCatalogRows<T>(rows: T[] | null | undefined, name: string): T[] {
  if (!Array.isArray(rows)) {
    throw new Error(`Dữ liệu ${name} không hợp lệ: SUCCESS phải trả danh sách (rỗng thật là [])`);
  }
  return rows;
}

/**
 * Gọi 1 endpoint danh mục bằng app-token His.NextJS → HIS.BaseAPI.
 * Trả mảng dòng ([] rỗng thật giữ, SUCCESS+null fail-closed
 * dot-2200). KHÔNG trả token ra ngoài, KHÔNG log token.
 * Ném lỗi khi upstream lỗi/lệch spec — route map `{ok:false, kind}`.
 */
export async function fetchCatalog<T>(
  operator: OperatorModel,
  call: CatalogCall,
  rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>,
): Promise<T[]> {
  const organizeId = call.withOrganizeId ? resolveOrganizeId(operator) : '';
  if (call.withOrganizeId && !organizeId) {
    throw new ApiError('Phiên đăng nhập thiếu thông tin cơ sở', { code: 'NO_ORGANIZE', status: 401 });
  }
  const token = await getAppToken();
  const rows = await baseApi().post(
    `/${call.path.replace(/^\/+/, '')}`,
    catalogEnvelope(call.withOrganizeId ? organizeId : undefined),
    baseApiTypedRows(rowSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return requireCatalogRows(rows, call.name);
}

/* ---- Response chuẩn (hợp đồng với dot-55 — không đổi shape) ---- */

/** Lấy operator từ session BFF; null khi chưa login/hết hạn. */
export function getCatalogOperator(req: NextRequest): OperatorModel | null {
  return getSession(req.cookies.get(SESSION_COOKIE)?.value);
}

/** Response 401 chuẩn khi chưa login (dùng chung cho mọi route danh mục). */
export function catalogUnauthorized(): NextResponse {
  return NextResponse.json(
    { ok: false, error: 'Phiên đăng nhập không hợp lệ', kind: 'AUTH' },
    { status: 401 },
  );
}

export function catalogOk(
  data: unknown[],
  endpoint: string,
  extra?: Record<string, unknown>,
): NextResponse {
  return NextResponse.json({
    ok: true,
    data,
    total: data.length,
    source: { endpoint },
    ...extra,
  });
}

/** Map lỗi upstream/auth thành `{ok:false, error, kind, detail?}`. */
export function catalogError(e: unknown, label: string): NextResponse {
  if (e instanceof ApiError && (e.status === 401 || e.code === 40000 || e.code === 40001)) {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập không hợp lệ, vui lòng đăng nhập lại', kind: 'AUTH' },
      { status: 401 },
    );
  }
  const detail = friendlyErrorMessage(e, 'Lỗi máy chủ');
  return NextResponse.json(
    { ok: false, error: `Không tải được ${label}`, kind: 'UPSTREAM', detail },
    { status: 502 },
  );
}

/* ---- Từ điển dùng chung — dot-127 (#140, copy mẫu PDS dot-121 #133) ---- */

// dot-2229 (verify221 partial-fix181, đóng residual field-level
// optStr/looseCode/looseStr của SysItemDetail; tiền lệ dot-2221
// notice, dot-2223 ward-bed, dot-2225 users, dot-2227
// ChargeCategory): đối chiếu spec .NET trực tiếp —
// GetItemDetailsListAsync (SystemController.cs:99-107) ->
// SysConfigDmnService.GetItemDetailsList (cs:256-272): mục lấy từ
// SysItemsDetailEntity (SysManage) lọc `zt == "1"` + OrganizeId
// thuộc {"*", orgId}, projection {Name, Code, zt} Adapt sang
// SysItemDetailVO. Entity nguồn: Name/Code đều [Required] +
// Nullable:False (SysItemsDetailEntity.cs:53-69) -> reqStr; zt bị
// lọc đúng "1" ở service -> reqStr (mẫu zt dot-2223). VO đích khai
// string? (SysItemDetailVO.cs:20-22) chỉ là kiểu chứa, không tạo
// null từ cột NOT NULL/điều kiện lọc. Trước đây name qua optStr
// (số ép thành chuỗi giả, null/thiếu/trắng/sai kiểu nuốt thành
// null), code qua looseCode (số giữ nguyên), zt qua looseStr
// (số/bool giữ nguyên) — BFF tu-dien trả 200 mục thiếu tên/mã/
// trạng thái giả. Nay fail-closed ở schema (fetchSysItems ném ->
// route tu-dien 502 tường minh); items [] rỗng thật (dot-2200) và
// type trailing-space giữ nguyên.
const reqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'chuỗi bắt buộc không được trắng');

/** 1 mục từ điển — probe dot-127: {name:"Tap doan", code:"001", zt:"1"} (field-level dot-2229). */
export const SysItemDetailSchema = z
  .object({ name: reqStr, code: reqStr, zt: reqStr })
  .passthrough();
export type SysItemDetail = z.infer<typeof SysItemDetailSchema>;

/**
 * 1 loại từ điển — GetItemDetailsList, 72 dòng probe dot-127 2026-12-14
 * (vd `OrganizeType` 7 mục, `XT_YP_TSSX` 5 mục, `DoctorTitle` 9 mục; tổng
 * 388 mục; 10 loại 0 mục). `type` là mã hệ thống, hiển thị nguyên văn
 * (probe có cả type trailing-space như `YB_DLBM ` — không trim, tránh lệch
 * khóa hệ thống; vài loại test như `test1803151207` hiện đúng dữ liệu).
 */
export const SysItemGroupSchema = z
  .object({
    type: z.string(),
    // dot-2200: Items luôn là List từ LINQ ToList (0 mục = []),
    // null/thiếu là lệch spec — không còn nullable/optional.
    items: baseApiTypedRows(SysItemDetailSchema),
  })
  .passthrough();
export type SysItemGroup = z.infer<typeof SysItemGroupSchema>;

/**
 * Lấy toàn bộ từ điển dùng chung bằng app-token His.NextJS → HIS.BaseAPI:
 * `POST api/system/GetItemDetailsList`, envelope {AppId, Timestamp,
 * OrganizeId} KHÔNG có field Data (L14-1, probe-gate dot-127 code 10000).
 * Ném lỗi khi upstream lỗi — route map thành 502. OrganizeId rỗng → caller
 * truyền fallback demo (thiếu OrganizeId upstream trả 40004, probe dot-121).
 * Token chỉ ở server, không trả ra browser, không log.
 */
export async function fetchSysItems(organizeId: string): Promise<SysItemGroup[]> {
  if (!organizeId) throw new Error('Phiên đăng nhập thiếu thông tin cơ sở');
  const token = await getAppToken();
  // dot-2075/2084: schema transform input unknown — T là OUTPUT (post dot-2081), không cast.
  const rows = await baseApi().post<SysItemGroup[]>(
    '/api/system/GetItemDetailsList',
    catalogEnvelope(organizeId),
    baseApiTypedRows(SysItemGroupSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return requireCatalogRows(rows, 'GetItemDetailsList');
}
