import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { formatDotNetTimestamp } from '@his-next/shared-types';
import type { OperatorModel } from '@his-next/shared-types';
import { baseApi, baseApiTypedRows } from './baseapi';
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
 * Đa số schema lỏng (optional + passthrough); riêng DepartSchema đã
 * siết field-level strict theo spec .NET + probe cột DB ở dot-2317
 * (xem khối đối chiếu trước DepartSchema), vẫn `.passthrough()`
 * field lạ vendor thêm.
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

// dot-2074: zt vô hướng giữ nguyên (chuỗi/số hữu hạn/bool .NET thật
// — ztLabel/userZtSuffix đã phân xử true/false), nhưng Infinity/NaN
// từng hiện thô 'Hiệu lực Infinity' và object/mảng ném vỡ cả danh
// sách; sai kiểu thành null (thiếu) như CIS dot-1767.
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
// dot-2074 (mẫu dot-2073 nullableStr): chỉ chuỗi thật (nguyên văn)
// + số hữu hạn mới thành chuỗi — bool/Infinity/NaN từng thành mã/tên
// giả ('true'/'Infinity'), object/mảng từng ném vỡ cả danh sách vì
// 1 dòng. Sai kiểu thành null (thiếu), null/thiếu giữ nguyên.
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
// dot-2074: chỉ số hữu hạn thật giữ nguyên — Infinity/NaN từng lọt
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
// dot-2317: looseCode (px/zxks) + optBool (yjbz) dot-2074/2076 đã
// gỡ vì DepartSchema nay strict field-level (px Int32? nullableInt,
// zxks String nullable, yjbz Boolean) — xem khối đối chiếu dưới.

/* ---- Kiểu strict field-level cho DepartSchema (dot-2317) ---- */
// dot-2317 (partial-fix269, verify309; đóng residual catalog
// DepartSchema lỏng mà dot-2307 svc để lại, cùng họ dot-2315
// web-base-web + dot-2316 web-cis): đường catalog
// /api/danh-muc?kind=khoa gọi CÙNG endpoint GetsysDepartList
// (OrgServiceController.cs:74-83, OrganizeId trắng -> FAIL, còn
// lại SUCCESS vô điều kiện, Data=List<SysDepartmentEntity> đầy
// đủ field, không subset/VO/LEFT JOIN) ->
// SysDepartmentDmnService.GetList (cs:22-25) -> FindAllWithAttr
// không lọc zt/OrganizeId. Entity SysDepartmentEntity.cs
// (Center): Id/OrganizeId/TopOrganizeId/Name/Code/zt/CreatorCode
// String non-nullable (cs:16,21,26,36,41,86,61), mzzybz Int32
// (cs:51), yjbz Boolean (cs:56), CreateTime DateTime
// non-nullable (cs:66); ParentId/py/zxks/ybksbm/zlks/iscz/
// ybksbm2/LastModifierCode String (cs:31,46,91,96,111,101,106,
// 76), LastModifyTime DateTime? (cs:71), px Int32? (cs:81).
// Probe SELECT read-only mới 2026-12-21 trong vòng này qua
// rs2-sql.sh (NewtouchHIS_Base.dbo.Sys_Department, 18 dòng, 18
// zt='1', khớp probe dot-2315/2316 cùng reachable set): cột NOT
// NULL Id/OrganizeId/TopOrganizeId/Name/Code/zt/CreatorCode/
// CreateTime + mzzybz tinyint + yjbz bit, null/trắng 0/18 ở
// field chuỗi bắt buộc; cột YES nullable ParentId (null 18/18),
// py (null 0), LastModifyTime/LastModifierCode (null 7/18), px
// (null 18/18), zxks (null 0), ybksbm (null 1/18), iscz/ybksbm2
// (null 18/18), zlks (null 0) nên không siết req dù probe 0
// null. Trước sửa schema chỉ khai 13 field qua optStr/optNum/
// optBool/looseStr/looseCode (dot-2074/2076 nuốt sai kiểu thành
// null/ép kiểu), creatorCode/createTime/lastModifyTime/
// lastModifierCode/iscz/ybksbm2/zlks không khai (passthrough
// không validate): dòng {}/all-null/thiếu/trắng/sai kiểu ở field
// bắt buộc vẫn qua thành khoa thiếu danh tính giả 200
// (filterByOrg còn giữ dòng không org). Nay reqStr/reqInt/
// boolean field NOT NULL đã chứng minh (khai đủ 20 field
// entity), strictNullableStr/nullableInt field cột nullable
// (null/thiếu/trắng giữ nguyên, sai kiểu fail); lệch spec ném
// BAD_SCHEMA -> route /api/danh-muc trả 502 tường minh; [] rỗng
// thật giữ nguyên, zt='0' hợp lệ vì service không lọc zt. Cột
// DB ngoài entity (ksdh/ksxx/UploadYB/RevokeYB) không khai —
// passthrough giữ nguyên, residual ghi report.
const departReqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'field khoa bắt buộc không được trắng');
const departReqInt = z.number().int().min(-2147483648).max(2147483647);
const departStrictNullableStr = z.string().nullable().optional();
const departNullableInt = departReqInt.nullable().optional();

/** Khoa — GetsysDepartList, 18 dòng probe (17 org demo + 1 org khác). */
export const DepartSchema = z
  .object({
    id: departReqStr,
    organizeId: departReqStr,
    topOrganizeId: departReqStr,
    parentId: departStrictNullableStr,
    name: departReqStr,
    code: departReqStr,
    py: departStrictNullableStr,
    mzzybz: departReqInt,
    yjbz: z.boolean(),
    creatorCode: departReqStr,
    createTime: departReqStr,
    lastModifyTime: departStrictNullableStr,
    lastModifierCode: departStrictNullableStr,
    px: departNullableInt,
    zt: departReqStr,
    zxks: departStrictNullableStr,
    ybksbm: departStrictNullableStr,
    iscz: departStrictNullableStr,
    ybksbm2: departStrictNullableStr,
    zlks: departStrictNullableStr,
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

/**
 * Gọi 1 endpoint danh mục BaseAPI bằng app-token. Ném lỗi khi upstream lỗi.
 *
 * dot-2264 (verify256, đóng residual nullable→[]): cả 5 endpoint qua
 * đây đều trả SUCCESS vô điều kiện với Data = List service, không
 * nhánh Data=null nào (khác menu dot-2226 list!=null?…:null):
 * - OrgServiceController.cs:59,65-66 GetsysStaffDutyList,
 *   cs:75,81-82 GetsysDepartList, cs:91,97-98 GetsysPatiAreaList
 *   (FAIL riêng khi thiếu OrganizeId, không phải SUCCESS+null).
 * - SystemController.cs:115,117-118 GetsysNationalityList,
 *   cs:126,128-129 GetsysNationList.
 * Service luôn List từ query SqlSugar, rỗng thật là []:
 * SysUserStaffDutyDmnService.cs:18,22,26 + SysWardDmnService.cs:
 * 17,19-20 (GetByWhereWithAttr), SysDepartmentDmnService.cs:22,24
 * (FindAllWithAttr), SysNationalityDmnService.cs:14,16-18 +
 * SysNationDmnService.cs:14,16-18 (GetListBySqlQuery); repository
 * SugarRepository.cs:466-468/497-499 ToListAsync, cs:571-578
 * SqlQueryAsync. Trước đây .nullable() + rows ?? [] biến
 * Data=null kèm SUCCESS (lệch spec) thành danh mục rỗng giả thành
 * công. Nay mảng bắt buộc: null/thiếu/rác → ApiClient BAD_SCHEMA,
 * route /api/danh-muc trả 502 tường minh; [] thật giữ nguyên.
 * Không siết tầng field trong vòng dot-2264 (DepartSchema siết
 * riêng ở dot-2317; guard opt/loose schema còn lại giữ nguyên).
 */
export async function fetchCatalog<T>(
  operator: OperatorModel,
  call: CatalogCall,
  rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>,
): Promise<T[]> {
  const organizeId = call.withOrganizeId ? resolveOrganizeId(operator) : '';
  if (call.withOrganizeId && !organizeId) throw new Error('Phiên đăng nhập thiếu thông tin cơ sở');
  const token = await getCatalogAppToken();
  return baseApi().post(
    `/${call.path.replace(/^\/+/, '')}`,
    catalogEnvelope(call.withOrganizeId ? organizeId : undefined),
    baseApiTypedRows(rowSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
}
