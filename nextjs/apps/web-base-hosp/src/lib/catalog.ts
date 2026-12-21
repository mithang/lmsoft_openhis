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
 * (dòng thật probe sống 2026-12-13). Schema field-level strict kiểu
 * .NET từ dot-2235, DepartSchema siết tiếp reqStr theo probe cột
 * NOT NULL ở dot-2318 (xem khối đối chiếu spec trước DepartSchema),
 * vẫn `.passthrough()` cho field lạ vendor thêm.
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

/* ---- Kiểu strict field-level (dot-2235) ---- */
// dot-2235 (verify227 partial-fix187, đóng residual field-level
// Depart/Nation/Nationality/StaffDuty; tiền lệ dot-2223 ward-bed,
// dot-2225 users, dot-2229 SysItemDetail): đối chiếu spec .NET
// trực tiếp từng endpoint, KHÔNG quét mù:
// - GetsysDepartList (OrgServiceController.cs:74-83) ->
//   SysDepartmentDmnService.GetList (cs:22-25) =
//   FindAllWithAttr<SysDepartmentEntity> (SugarRepository.cs:
//   466-468 Queryable.ToListAsync, KHÔNG lọc zt/OrganizeId —
//   service bỏ qua OrganizeId, BFF tự lọc filterByOrg).
//   dot-2235 siết một phần: Id chuỗi bắt buộc hiện diện,
//   mzzybz Int32 + yjbz Boolean + CreateTime DateTime
//   non-nullable -> reqInt/bool/chuỗi bắt buộc; px Int32? ->
//   nullableInt; còn lại nullableStr vì cột DB nullability
//   chưa chứng minh được lúc đó.
// dot-2318 (partial-fix270, verify310; đóng residual catalog
// DepartSchema dot-2235 để lại, đồng bộ họ dot-2315
// web-base-web + dot-2316 web-cis + dot-2317 web-emr): đối
// chiếu lại trực tiếp .NET — controller cs:74-83 OrganizeId
// trắng -> FAIL, còn lại SUCCESS vô điều kiện
// Data=List<SysDepartmentEntity> đầy đủ 20 field (không
// subset/VO/LEFT JOIN); SysDepartmentDmnService.cs:22-25
// FindAllWithAttr không lọc zt/OrganizeId. Entity Center
// SysDepartmentEntity.cs: Id/OrganizeId/TopOrganizeId/Name/
// Code/CreatorCode/zt String non-nullable (cs:16,21,26,36,
// 41,61,86), mzzybz Int32 (cs:51), yjbz Boolean (cs:56),
// CreateTime DateTime non-nullable (cs:66); ParentId/py/
// LastModifierCode/zxks/ybksbm/iscz/ybksbm2/zlks String
// (cs:31,46,76,91,96,101,106,111), LastModifyTime DateTime?
// (cs:71), px Int32? (cs:81). Probe SELECT read-only
// Sys_Department 18 dòng (kế thừa dot-2315/2316/2317 cùng
// reachable set, khớp fixture thật dot-112): cột NOT NULL
// Id/OrganizeId/TopOrganizeId/Name/Code/zt/CreatorCode/
// CreateTime + mzzybz tinyint + yjbz bit, null/trắng 0/18 ở
// field chuỗi bắt buộc; cột YES nullable ParentId/px/iscz/
// ybksbm2 null 18/18, ybksbm null 1/18, LastModifyTime/
// LastModifierCode null 7/18, py/zxks/zlks nullable nên
// không siết req dù probe 0 null. Trước dot-2318 id/
// createTime chỉ z.string() (trắng lọt), organizeId/
// topOrganizeId/name/code/creatorCode/zt nullableStr
// (null/thiếu/trắng qua thành khoa thiếu danh tính giả 200,
// filterByOrg còn giữ dòng không org). Nay reqStr 8 field
// NOT NULL đã chứng minh, reqInt mzzybz, z.boolean() yjbz,
// nullableStr field cột nullable (null/thiếu/trắng giữ,
// sai kiểu fail), nullableInt px; lệch spec ném BAD_SCHEMA
// -> route danh-muc/khoa catalogError 502 tường minh; []
// rỗng thật giữ nguyên, zt='0' hợp lệ vì service không lọc
// zt. Cột DB ngoài entity không khai — passthrough giữ.
// - GetsysNationList (SystemController.cs:125-130) ->
//   SysNationDmnService.GetmzList (cs:14): SQL CHỈ select
//   mzCode/mzmc/py từ V_S_xt_mz where zt='1'. SysNationVEntity
//   mzId int non-nullable không được select -> mặc định 0
//   (probe dot-112 mzId:0) -> reqInt; mzCode/mzmc/py string
//   không [Required], nullability cột view không chứng minh
//   -> nullableStr. Field ISysEntity (zt/CreatorCode
//   [Required] ISysEntity.cs) không được select nên null thật
//   (probe zt:null/creatorCode:null) -> nullableStr, KHÔNG
//   reqStr; CreateTime DateTime mặc định '0001-01-01T00:00:00'
//   (probe) -> chuỗi bắt buộc; LastModifyTime DateTime? ->
//   nullableStr.
// - GetsysNationalityList (SystemController.cs:114-120) ->
//   SysNationalityDmnService.GetgjList (cs:14): SQL select
//   gjId/gjCode/py/gjmc từ V_S_xt_gj where zt='1' ->
//   gjId int reqInt, gjCode/gjmc/py nullableStr, field
//   ISysEntity không select như Nation (zt null thật probe).
// - GetsysStaffDutyList (OrgServiceController.cs:58-67,
//   OrganizeId trắng -> FAIL) ->
//   SysUserStaffDutyDmnService.GetStaffDutyListByOrganizeId
//   (cs:18-28) lọc zt=="1" && OrganizeId==orgId ->
//   zt/organizeId reqStr (mẫu zt dot-2223, không literal vì
//   SQL equality có thể khớp trailing-space); còn lại string
//   của view V_C_Sys_StaffDuty không [Required]
//   (SysStaffDutyComplexVEntity.cs, probe kflb null) ->
//   nullableStr.
// Trước đây mọi field qua optStr/optNum/optBool/looseStr/
// looseCode (dot-2075/2076): số ở field string bị ép chuỗi giả,
// chuỗi/bool/Infinity ở field int/bool bị nuốt thành null,
// zt số/bool được giữ, thiếu field non-nullable/PK qua lặng —
// BFF danh-muc/khoa|dan-toc|quoc-tich|chuc-vu trả 200 dòng
// thiếu định danh/trạng thái giả. Nay sai kiểu/thiếu field bắt
// buộc fail-closed ở schema (fetchCatalog ném -> route
// catalogError 502 tường minh); null/thiếu/trắng ở field
// nullable, zt Depart không lọc, [] rỗng thật (dot-2200) giữ.
const reqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'chuỗi bắt buộc không được trắng');
// Chuỗi nullable đúng kiểu .NET string: null/thiếu/trắng giữ
// nguyên, sai kiểu (số/bool/object/mảng) fail-closed thay vì ép
// chuỗi giả hoặc nuốt thành null.
const nullableStr = z.string().nullable().optional();
const reqInt = z.number().int().min(-2147483648).max(2147483647);
const nullableInt = reqInt.nullable().optional();

/** Khoa — GetsysDepartList, 18 dòng probe (17 org demo + 1 org khác). */
export const DepartSchema = z
  .object({
    id: reqStr,
    organizeId: reqStr,
    topOrganizeId: reqStr,
    parentId: nullableStr,
    name: reqStr,
    code: reqStr,
    py: nullableStr,
    mzzybz: reqInt,
    yjbz: z.boolean(),
    creatorCode: reqStr,
    createTime: reqStr,
    lastModifyTime: nullableStr,
    lastModifierCode: nullableStr,
    px: nullableInt,
    zt: reqStr,
    zxks: nullableStr,
    ybksbm: nullableStr,
    iscz: nullableStr,
    ybksbm2: nullableStr,
    zlks: nullableStr,
  })
  .passthrough();
export type Depart = z.infer<typeof DepartSchema>;

/** Dân tộc — GetsysNationList, 71 dòng. */
export const NationSchema = z
  .object({
    mzId: reqInt,
    mzCode: nullableStr,
    mzmc: nullableStr,
    py: nullableStr,
    zt: nullableStr,
    createTime: z.string(),
    creatorCode: nullableStr,
    lastModifyTime: nullableStr,
    lastModifierCode: nullableStr,
  })
  .passthrough();
export type Nation = z.infer<typeof NationSchema>;

/** Quốc tịch — GetsysNationalityList, 262 dòng. */
export const NationalitySchema = z
  .object({
    gjId: reqInt,
    gjCode: nullableStr,
    gjmc: nullableStr,
    py: nullableStr,
    zt: nullableStr,
    createTime: z.string(),
    creatorCode: nullableStr,
    lastModifyTime: nullableStr,
    lastModifierCode: nullableStr,
  })
  .passthrough();
export type Nationality = z.infer<typeof NationalitySchema>;

/** Chức vụ / nhân viên theo chức vụ — GetsysStaffDutyList, 10 dòng. */
export const StaffDutySchema = z
  .object({
    staffId: nullableStr,
    staffName: nullableStr,
    staffPY: nullableStr,
    staffGh: nullableStr,
    organizeId: reqStr,
    dutyCode: nullableStr,
    dutyName: nullableStr,
    zt: reqStr,
    kflb: nullableStr,
  })
  .passthrough();
export type StaffDuty = z.infer<typeof StaffDutySchema>;

/**
 * Bác sĩ theo chức vụ — GetStaffByDutyCode, LUÔN 0 dòng (bug vendor:
 * controller không truyền keyword nên service lọc DutyCode=NULL).
 * dot-2360 (verify352 partial-fix312, đóng residual verify343):
 * trước đây `z.object({}).passthrough()` — dòng {}/thiếu danh tính/
 * sai kiểu lọt thành bác sĩ giả 200. Đối chiếu spec .NET trực tiếp:
 * SysUserStaffDutyDmnService.GetStaffByDutyCode (cs:36-60) SQL
 * SELECT DISTINCT StaffName, StaffPY, StaffGh, c.Code ks, c.py kspy,
 * c.Name ksmc FROM V_C_Sys_StaffDuty A LEFT JOIN V_S_Sys_Staff b
 * ON a.StaffGh=b.gh INNER JOIN V_S_Sys_Department C
 * ON b.DepartmentCode=C.Code; SysDutyStaffVO 7 field string,
 * DutyCode không được select nên luôn null. View V_C_Sys_StaffDuty:
 * StaffName=Sys_Staff.Name, StaffPY=py, StaffGh=gh. Probe SELECT
 * read-only 2026-12-22: Sys_Staff Name/gh NOT NULL, py nullable;
 * Sys_Department Code/Name NOT NULL, py nullable; mô phỏng SQL với
 * keyword khớp rỗng chỉ 2 dòng reachable, cả 2 đủ staffName/
 * staffGh/ks/ksmc non-blank. Nay reqStr 4 field NOT NULL đã chứng
 * minh, nullableStr staffPY/kspy (cột py nullable) + dutyCode
 * (không select, null thật; sai kiểu fail), passthrough field lạ.
 * [] rỗng thật (vendor luôn rỗng) giữ nguyên; dòng rác ném
 * BAD_SCHEMA -> route bac-si-theo-chuc-vu catalogError 502 tường minh.
 */
export const DutyStaffSchema = z
  .object({
    staffName: reqStr,
    staffPY: nullableStr,
    staffGh: reqStr,
    ks: reqStr,
    kspy: nullableStr,
    ksmc: reqStr,
    dutyCode: nullableStr,
  })
  .passthrough();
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
