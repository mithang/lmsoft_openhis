import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiError } from '@his-next/api-client';
import { formatDotNetTimestamp } from '@his-next/shared-types';
import type { OperatorModel } from '@his-next/shared-types';
import { baseApi, baseApiTypedRows } from './baseapi';
import { getSession, SESSION_COOKIE } from './session';
import { BFF_APP_ID, getUserToken } from './user-token';

/**
 * Danh mục dùng chung chỉ-đọc — dot-55 (#60, Base Web).
 *
 * Nguồn field: `/tmp/dot55-probe-results.json` (probe sống 12/13 endpoint
 * BaseAPI 7001 bằng token user thật 000000, 2026-12-12). Mọi schema đều lỏng
 * (field optional + `.passthrough()`): vendor có thể trả null ở bất kỳ cột
 * nào (probe đã gặp `px: null`, `zt: null`, `lastModifyTime: null`…), và
 * `zt` lúc là `"1"` (string) lúc là số — schema không được vỡ vì một field.
 *
 * Envelope gửi BaseAPI (khác `baseapi.ts`: endpoint danh mục yêu cầu
 * `OrganizeId` ở TOP-LEVEL, và probe đã verify với `AppId: "His.NextJS"`):
 * `{AppId:"His.NextJS", Timestamp ISO8601, OrganizeId?, Data?}`.
 * KHÔNG để client tự truyền OrganizeId/UserId — chỉ lấy từ session
 * server-side (`operator.topOrganizeId`, đã verify = org demo 6d5752a7-…).
 *
 * LỆCH ĐÃ BIẾT (ghi rõ ở route, không bịa dữ liệu):
 * - GetsysDepartList trả TOÀN BỘ khoa zt=1 (17 org demo + 1 org khác) vì
 *   service bỏ qua OrganizeId → BFF PHẢI lọc bằng `filterByOrg`.
 * - GetStaffByDutyCode luôn trả rỗng (bug vendor: controller không truyền
 *   DutyCode; probe lại với Data="gatjys" vẫn 0 dòng).
 * - GetsysWardDeptRelation chỉ nhận OrganizeId, không nhận DeptId.
 * - GetSysFailedCodeMessageMapList 0 dòng là dữ liệu thật (bảng đang trống).
 * - GetMenubyId FAIL 40004 (lệch DB UnionDb vs BaseDb) → KHÔNG build route.
 */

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

/** Tính chất bệnh nhân — GetsysPatientNatureList, 3 dòng. */
export const PatientNatureSchema = z
  .object({
    brxzbh: optNum,
    organizeId: optStr,
    brxz: looseCode,
    brxzmc: optStr,
    py: optStr,
    brxzlb: looseCode,
    ybjylx: optStr,
    ybtsdy: optStr,
    jyfyfw: optStr,
    pzbz: looseCode,
    mzzybz: looseCode,
    bzs: optStr,
    sqjmbz: optStr,
    zhxz: optStr,
    zt: looseStr,
    syybbf: optStr,
    brxxpz: optStr,
    fpdymb: optStr,
    fpdyghmb: optStr,
    creatorCode: optStr,
    createTime: optStr,
    lastModifyTime: optStr,
    lastModifierCode: optStr,
    px: looseCode,
    bz: optStr,
    parentId: optStr,
    insutype: optStr,
  })
  .passthrough();
export type PatientNature = z.infer<typeof PatientNatureSchema>;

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

/**
 * Bác sĩ theo chức vụ — GetStaffByDutyCode, LUÔN 0 dòng (bug vendor).
 * Field đúng SysDutyStaffVO (BaseAPI camelCase): chỉ có `dutyCode`,
 * KHÔNG có `dutyName`/`staffId` (dot-1308).
 */
export const DutyStaffSchema = z
  .object({
    staffName: optStr,
    staffPY: optStr,
    staffGh: optStr,
    ks: optStr,
    ksmc: optStr,
    kspy: optStr,
    dutyCode: optStr,
  })
  .passthrough();
export type DutyStaff = z.infer<typeof DutyStaffSchema>;

/** Khu bệnh — GetsysPatiAreaList, 3 dòng. */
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

/** Quan hệ khoa–khu — GetsysWardDeptRelation, 4 dòng. */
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

/** Nhóm thu phí — GetsysMajorClassList, 57 dòng. */
export const MajorClassSchema = z
  .object({
    dlId: optNum,
    dlCode: optStr,
    dlmc: optStr,
    organizeId: optStr,
    py: optStr,
    mzprintreportcode: optStr,
    mzprintbillcode: optStr,
    parentId: optStr,
    reportdlcode: optStr,
    dllb: optNum,
    zt: looseStr,
  })
  .passthrough();
export type MajorClass = z.infer<typeof MajorClassSchema>;

/** Hình thức trả tiền mặt — GetSysForCashPayList, 3 dòng. */
export const CashPaySchema = z
  .object({
    xjzffsbh: optNum,
    xjzffs: looseCode,
    xjzffsmc: optStr,
    zhxz: optStr,
    zt: looseStr,
    creatorCode: optStr,
    createTime: optStr,
    lastModifyTime: optStr,
    lastModifierCode: optStr,
    px: optNum,
  })
  .passthrough();
export type CashPay = z.infer<typeof CashPaySchema>;

/**
 * Từ điển hệ thống — GetItemDetailsList, 72 dòng nhóm theo `type`
 * (vd `OrganizeType`, `XT_YP_TSSX`). Shape thật (dot-1382, đối chiếu VO
 * SysItemExtendVO/SysItemDetailVO + service): `items` là MẢNG mục con
 * {name, code, zt} (zt luôn "1" do service lọc; nhóm rỗng → []), không
 * phải object/dictionary như comment cũ. VO khai Items nullable nên giữ
 * `.nullable()`; field mục con string? → optStr, passthrough để vendor
 * thêm cột không vỡ cả list (fetchCatalog parse z.array — 1 dòng vỡ là
 * hỏng toàn bộ danh sách).
 */
export const SysItemSchema = z
  .object({
    type: z.string(),
    items: baseApiTypedRows(z.object({ name: optStr, code: optStr, zt: optStr }).passthrough())
      .nullable()
      .optional(),
  })
  .passthrough();
export type SysItem = z.infer<typeof SysItemSchema>;

/**
 * Mã lỗi — GetSysFailedCodeMessageMapList, 0 dòng (bảng đang trống).
 * Field đúng SysFailedCodeMessageMappEntity: thông báo là `msg`,
 * KHÔNG có `message` (dot-1308).
 */
export const FailedCodeMessageSchema = z
  .object({
    id: optStr,
    organizeId: optStr,
    topOrganizeId: optStr,
    code: optStr,
    msg: optStr,
    px: optNum,
    createTime: optStr,
  })
  .passthrough();
export type FailedCodeMessage = z.infer<typeof FailedCodeMessageSchema>;

/* ---- Envelope + lọc org ---- */

/**
 * Envelope gửi BaseAPI cho endpoint danh mục — đúng body probe đã verify:
 * `{AppId:"His.NextJS", Timestamp ISO8601, OrganizeId?, Data?}`.
 * `OrganizeId` chỉ kèm khi endpoint yêu cầu (dan-toc/quoc-tich/tra-tien-mat
 * probe KHÔNG gửi OrganizeId vì action không nhận request).
 */
export function catalogEnvelope(organizeId?: string | null, data?: unknown) {
  const body: Record<string, unknown> = {
    AppId: BFF_APP_ID,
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
  if (!organizeId) return rows;
  const want = organizeId.toLowerCase();
  return rows.filter((r) => {
    const org = typeof r['organizeId'] === 'string' ? r['organizeId'].toLowerCase() : null;
    const top = typeof r['topOrganizeId'] === 'string' ? r['topOrganizeId'].toLowerCase() : null;
    if (!org && !top) return true;
    return org === want || top === want;
  });
}

/* ---- Gọi BaseAPI kèm Bearer token user thật ---- */

export interface CatalogCall {
  /** Đường dẫn BaseAPI, vd `api/organize/GetsysDepartList`. */
  path: string;
  /** Tên endpoint ghi vào `source.endpoint`, vd `GetsysDepartList`. */
  name: string;
  /** Có gửi OrganizeId top-level không (endpoint yêu cầu). */
  withOrganizeId: boolean;
}

/**
 * Gọi 1 endpoint danh mục bằng JWT theo user thật. Trả mảng dòng.
 * KHÔNG bao giờ trả token ra ngoài, KHÔNG log token (ApiClient đã redact).
 * Ném ApiError khi upstream lỗi — route map thành `{ok:false, kind}`.
 *
 * dot-2282 (verify274 partial-fix234, đóng residual nullable→[],
 * mẫu web-emr dot-2264): cả 13 endpoint qua đây đều trả SUCCESS vô
 * điều kiện với Data = List<...> service, KHÔNG nhánh Data=null nào
 * (khác menu SystemController.cs:52,72 `list != null ? Adapt : null`
 * — null ở menu là rỗng thật, giữ BaseApiMenuRowsSchema):
 * - OrgServiceController.cs:59,65-66 GetsysStaffDutyList,
 *   cs:75,81-82 GetsysDepartList, cs:91,97-98 GetsysPatiAreaList,
 *   cs:107,113-114 GetsysMajorClassList, cs:123,129-130
 *   GetStaffByDutyCode, cs:139,145-146 GetsysPatientNatureList,
 *   cs:155,161-162 GetsysWardDeptRelation, cs:171,177-178
 *   GetSysFailedCodeMessageMapList (FAIL riêng khi thiếu
 *   OrganizeId, không phải SUCCESS+null).
 * - SystemController.cs:99,105-106 GetItemDetailsList (FAIL riêng
 *   khi thiếu OrganizeId), cs:115,117-118 GetsysNationalityList,
 *   cs:126,128-129 GetsysNationList, cs:137,139-140
 *   GetSysForCashPayList, cs:148,150-151 GetRegAppList.
 * Service luôn List từ query SqlSugar/LINQ, rỗng thật là []:
 * GetByWhereWithAttr (SysUserStaffDutyDmnService.cs:18-26,
 * SysWardDmnService.cs:17-20 GetbqList, SysChargeCategoryDmnService
 * .cs:14-17, SysPatBasicInfoAppDmnService.cs:12-15,
 * SysForCashPayDmnService.cs:15-17), FindAllWithAttr
 * (SysDepartmentDmnService.cs:22-24, SysFailedCodeMessageMapp
 * DmnService.cs:14-22 — nhánh orgId trống không tới được vì
 * controller đã chặn), GetListBySqlQuery (SysNationDmnService
 * .cs:14-18, SysNationalityDmnService.cs:14-18,
 * SysUserStaffDutyDmnService.cs:36,51-55 GetStaffByDutyCode,
 * SysWardDmnService.cs:29,44-48 GetWardbyDept), LINQ ToList+Adapt
 * (SysConfigDmnService.cs:256-274 GetItemDetailsList,
 * AppManageDmnService.cs:29-32 GetRegAppList); repository
 * SugarRepository.cs:466-468/497-499 ToListAsync, cs:571-578
 * SqlQueryAsync. Trước đây nullable + fallback rỗng biến Data=null
 * kèm SUCCESS (lệch spec) thành danh mục rỗng giả thành công. Nay
 * mảng bắt buộc: null/thiếu/rác → ApiClient BAD_SCHEMA, route
 * /api/danh-muc + /api/applications trả 502 tường minh qua
 * catalogError; [] thật giữ nguyên. Không siết tầng field trong
 * vòng này (guard opt/loose + SysItem items nullable giữ nguyên).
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
  const token = await getUserToken(operator);
  return baseApi().post(
    `/${call.path.replace(/^\/+/, '')}`,
    catalogEnvelope(call.withOrganizeId ? organizeId : undefined),
    baseApiTypedRows(rowSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
}

/* ---- Response chuẩn (hợp đồng với builder B — không đổi shape) ---- */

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
