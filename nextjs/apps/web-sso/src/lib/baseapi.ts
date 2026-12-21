import { createHash } from 'node:crypto';
import { ApiClient } from '@his-next/api-client';
import {
  DrugFormulationUsageSchema,
  DrugUsageRequestSchema,
  DrugUsageSchema,
  formatDotNetTimestamp,
  LoginBOSchema,
  MenuAuthRequestSchema,
  OLPaginationSchema,
  OperatorModelSchema,
  QueryParamsBaseSchema,
  SysDepartmentSchema,
  SysOrgVoSchema,
  SysUserVSchema,
} from '@his-next/shared-types';
import { z } from 'zod';
import { baseApiAppId, baseApiUrl } from './env';
import { BFF_APP_ID, getServiceToken, getUserToken } from './user-token';
import { normalizeRegApp, type RegApp } from './reg-apps';
export { authTypeLabel, normalizeRegApp, type RegApp } from './reg-apps';
import type { OperatorModel } from '@his-next/shared-types';
import { normalizeMenuNode, normalizeSysUser, type MenuNode, type SysUserRow } from './menu-admin';

/**
 * BFF client gọi BaseAPI .NET THẬT (http://127.0.0.1:7001) — portal SSO.
 * Sao theo mẫu web-sample (Phase 0) + web-mrqc (P1), đổi AppId mặc định sang
 * His.SSO (verify trong HIS.SSO/appsettings.json: BusinessConfig.AppId =
 * "His.SSO" — AppId này là danh tính của chính cổng SSO .NET 5208).
 *
 * RANH GIỚI AUTH — đã verify live (BaseAPI có global AuthorizeFilter,
 * mọi controller mặc định yêu cầu JWT, trừ [AllowAnonymous]):
 *
 *  KHÔNG CẦN JWT (AllowAnonymous) — dùng được ngay:
 *  - POST api/login/CheckPwd {Request<LoginBO>} -> BusResult<SysUserVEntity>
 *  - POST api/system/GetMediUsageList {Request<DrugUsageRequest>} -> BusResult<DrugUsageEntity[]>
 *  - POST api/system/GetDrugFormulationUsageList {Request<string>} -> BusResult<DrugFormulationUsageVO[]>
 *
 *  CẦN JWT (401 "Xác thực token thất bại" khi không có Bearer) — đã mở khóa
 *  cho GetRegAppList ở dot-53 (#58) và cho GetMenuListbyAppId ở dot-54 (#59,
 *  CIS), GetMenuList + GetSysUserPage + BuildLoginStatusOpr ở dot-63 (#85):
 *  BFF xin JWT theo user thật từ AuthCenter 8015 (`@/lib/user-token`,
 *  GetUserToken caller His.NextJS) rồi gọi kèm `Authorization: Bearer
 *  <token>` + `OrganizeId` ở mức request (mẫu dot-54); các hàm còn lại vẫn
 *  BLOCKED cho tới khi có vòng mở tương tự:
 *  - POST api/organize/OrgList, GetsysDepartList
 *  - POST api/system/GetAppMenuList
 *  BFF KHÔNG tự mint JWT (cần AppSecret), KHÔNG đoán credential. Các hàm
 *  JWT-gated chưa mở dưới đây chỉ dùng để PROBE trạng thái thật (route
 *  /api/connection-status) — không bịa dữ liệu từ lỗi 401.
 *
 *  Wire format (verify live): response bọc
 *  {httpStatus, message, busData:{code,msg,data}, timeOut}; body camelCase;
 *  Timestamp PHẢI là ISO 8601.
 */
// dot-2116: rows passthrough (mảng object rỗng) còn trần — 1 dòng null/số/chuỗi/mảng lồng ném vỡ cả danh sách
// menu/ứng dụng, trong khi pagedRows (dot-2108/2114) và baseapi
// sett/cis/or/pds/mobile (dot-2115) đã lọc dòng object thật. Dòng gốc
// là entity object (List<SysModuleVO>/List<AuthAppVO>/SysUserVO — HIS.BaseAPI
// SystemController/SysUserController); lọc dòng rác, data không phải
// mảng vẫn fail-closed như cũ.
// dot-2283 (verify275 partial-fix235, đóng residual nullable theo
// spec .NET trực tiếp từng endpoint dùng schema này): chỉ menu có
// nhánh Data=null+SUCCESS tường minh (BaseApiMenuRowsSchema dưới);
// GetRegAppList (SystemController.cs:148-151 SUCCESS vô điều kiện,
// AppManageDmnService.cs:29-32 GetByWhere zt="1" ToListAsync
// SugarRepository.cs:246-249 + Adapt, không nhánh null) và
// GetSysUserPage rows (SysUserController.cs:28-31, service
// SysUserDmnService.cs:24,56-78 qua GetJoinOrderbyPageList
// BaseDmnService.cs:276-285 rows=ToPageListAsync) luôn List —
// null/thiếu là lệch spec, giữ/bắt buộc mảng để fail-closed lỗi
// tường minh thay danh sách rỗng giả. Không siết tầng field.
export const BaseApiRowsSchema = z
  .array(z.unknown())
  .transform((rows) =>
    rows.filter(
      (r): r is Record<string, unknown> =>
        !!r && typeof r === 'object' && !Array.isArray(r),
    ),
  );

// dot-2283: riêng menu, cả ba endpoint web-sso dùng đều trả
// Data = list != null ? list.Adapt<List<SysModuleVO>>() : null với
// code SUCCESS (SystemController.cs:52 GetMenuList, cs:72
// GetAppMenuList, cs:88 GetMenuListbyAppId) — service trả
// null/default khi 0 module hợp lệ / vai trò không có module nào
// (SysConfigDmnService.cs:81-83 GetMenuListbyAppId; cs:109-111,
// 157-159 overload appId cho GetAppMenuList; cs:187-189,235-237
// overload org cho GetMenuList), tức null là rỗng thật theo spec,
// không phải lỗi. Trước đây schema mảng trần biến rỗng thật thành
// BAD_SCHEMA/502 giả; nay null -> [], dòng rác vẫn lọc như
// dot-2116, data rác không mảng vẫn fail-closed.
export const BaseApiMenuRowsSchema = BaseApiRowsSchema.nullable().transform(
  (rows) => rows ?? [],
);

// dot-2118: z.array(XSchema) strict còn trần ở BaseAPI — 1 dòng
// null/số/chuỗi/mảng lồng hoặc thiếu field bắt buộc (DrugUsage
// yfId/yfCode/yfmc, SysDepartment id) ném vỡ cả danh sách, trong
// khi BaseApiRowsSchema (dot-2116) đã lọc dòng rác cho passthrough
// (kể cả rows SysUserVO của GetSysUserPage — giữ nguyên đường
// normalizeSysUser) và sett/cis/or/pds/sample/mobile đã chốt typed
// rows ở dot-2117. Backend HIS.BaseAPI trả List<DrugUsageEntity>/
// List<DrugFormulationUsageVO> (SystemController.cs:162,174),
// List<SysOrgVo>/List<SysDepartmentEntity>
// (OrgServiceController.cs:41,75) — dòng hợp lệ giữ nguyên output
// schema cũ (kể cả guard field dot-2077/2078), dòng rác bị bỏ,
// không bịa danh tính; data không phải mảng vẫn fail-closed.
export function baseApiTypedRows<T>(rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>) {
  return z.array(z.unknown()).transform((rows, ctx): T[] => {
    const valid = rows.flatMap((r) => {
      const parsed = rowSchema.safeParse(r);
      return parsed.success ? [parsed.data] : [];
    });
    // Mảng có dòng mà 0 dòng hợp lệ = lệch schema, fail-closed
    // như cũ thay vì rỗng giả (mẫu dot-2117).
    if (rows.length > 0 && valid.length === 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Không có dòng dữ liệu hợp lệ' });
      return z.NEVER;
    }
    return valid;
  });
}
export const DrugUsageRowsSchema = baseApiTypedRows(DrugUsageSchema);
export const DrugFormulationUsageRowsSchema = baseApiTypedRows(DrugFormulationUsageSchema);
export const SysOrgVoRowsSchema = baseApiTypedRows(SysOrgVoSchema);
export const SysDepartmentRowsSchema = baseApiTypedRows(SysDepartmentSchema);

let _client: ApiClient | null = null;
export function baseApi(): ApiClient {
  _client ??= new ApiClient({ baseUrl: baseApiUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _client;
}

function envelope<T>(data: T, appId = baseApiAppId(), organizeId?: string) {
  // Chỉ kèm OrganizeId khi caller truyền — CheckPwd (AllowAnonymous) giữ
  // nguyên body cũ không có field này, tránh đổi hành vi đã verify.
  return organizeId
    ? { AppId: appId, OrganizeId: organizeId, Timestamp: formatDotNetTimestamp(), Data: data }
    : { AppId: appId, Timestamp: formatDotNetTimestamp(), Data: data };
}

/** OrganizeId ở mức request — bắt buộc cho các endpoint JWT-gated (mẫu dot-54). */
function requestOrganizeId(operator: OperatorModel): string {
  const organizeId = operator.topOrganizeId ?? operator.organizeId ?? '';
  if (!organizeId) throw new Error('Phiên đăng nhập thiếu mã tổ chức');
  return organizeId;
}

/** UserId GUID bắt buộc — BẪY dot-63: endpoint tra theo Sys_User.Id, KHÔNG phải Account "000000". */
function requestUserId(operator: OperatorModel): string {
  const userId = operator.userId ?? '';
  if (!userId) throw new Error('Phiên đăng nhập thiếu mã người dùng');
  return userId;
}

/** CheckPwd — AllowAnonymous. Password MD5 ở server (mật khẩu gốc không log/không lưu). */
export async function checkPwd(username: string, passwordPlain: string) {
  const md5 = createHash('md5').update(passwordPlain, 'utf8').digest('hex');
  const parsed = LoginBOSchema.parse({ Username: username, Password: md5 });
  return baseApi().post('/api/login/CheckPwd', envelope(parsed), SysUserVSchema);
}

/** Cách dùng thuốc — AllowAnonymous. Dữ liệu tham chiếu thật (SSO không có luồng nghiệp vụ nào dùng tới — xem ROUTE-INVENTORY.md §0). */
export async function getMediUsageList(code?: string, yplx?: number) {
  const req = DrugUsageRequestSchema.parse({ code: code ?? undefined, yplx: yplx ?? undefined });
  return baseApi().post('/api/system/GetMediUsageList', envelope(req), DrugUsageRowsSchema);
}

/** Dạng bào chế ↔ cách dùng — AllowAnonymous (Data là string rỗng). */
export async function getDrugFormulationUsageList() {
  return baseApi().post('/api/system/GetDrugFormulationUsageList', envelope(''), DrugFormulationUsageRowsSchema);
}

/* ---- JWT-GATED (401 khi chưa có JWT) ---- */

/**
 * Operator đầy đủ (vai trò/khoa) — ĐÃ MỞ KHÓA ở dot-63 (#85).
 * Session BFF chỉ có danh tính CheckPwd (userId GUID + topOrganizeId, không
 * roleIdList) nên các hàm cần phân quyền tự gọi hàm này để enrich trước.
 * Dùng JWT theo user thật + OrganizeId ở mức request; UserId PHẢI là GUID
 * Sys_User.Id (bẫy dot-63: truyền Account "000000" → data=null).
 */
export async function buildLoginStatusOpr(operator: OperatorModel): Promise<OperatorModel> {
  const token = await getUserToken(operator);
  const userId = requestUserId(operator);
  const organizeId = requestOrganizeId(operator);
  return baseApi().post(
    '/api/login/BuildLoginStatusOpr',
    envelope(userId, BFF_APP_ID, organizeId),
    OperatorModelSchema,
    { headers: { Authorization: `Bearer ${token}` } },
  );
}

export async function getUserInfoByToken(accessToken: string): Promise<boolean> {
  try {
    const raw = await baseApi().post('/api/login/GetUserInfo', envelope({ access_token: accessToken }), z.unknown());
    return raw !== null && raw !== undefined;
  } catch {
    return false;
  }
}


/* ---- dot-160: token dịch vụ cho 5 endpoint trang chủ ---- */

/** Tổ chức demo — fallback envelope khi session thiếu TopOrganizeId (mẫu các BFF parity). */
const SVC_DEMO_ORGANIZE_ID = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

export interface SvcOperatorContext {
  userId?: string | null;
  roleIdList?: string[] | null;
  isRoot?: boolean;
  isAdministrator?: boolean;
  organizeId?: string | null;
  topOrganizeId?: string | null;
}

function svcOrganizeId(operator?: SvcOperatorContext | null): string {
  return operator?.topOrganizeId || operator?.organizeId || SVC_DEMO_ORGANIZE_ID;
}

/** Envelope BaseAPI khi gọi bằng JWT dịch vụ: AppId caller His.NextJS + OrganizeId của phiên. */
function svcEnvelope<T>(data: T, operator?: SvcOperatorContext | null) {
  return {
    AppId: 'His.NextJS',
    OrganizeId: svcOrganizeId(operator),
    Timestamp: formatDotNetTimestamp(),
    Data: data,
  };
}

async function svcAuth(operator?: SvcOperatorContext | null) {
  const token = await getServiceToken(svcOrganizeId(operator));
  return { headers: { Authorization: `Bearer ${token}` } };
}

export async function getOrgList(operator?: SvcOperatorContext | null) {
  return baseApi().post('/api/organize/OrgList', svcEnvelope('', operator), SysOrgVoRowsSchema, await svcAuth(operator));
}

export async function getDepartList(operator?: SvcOperatorContext | null) {
  return baseApi().post('/api/organize/GetsysDepartList', svcEnvelope('', operator), SysDepartmentRowsSchema, await svcAuth(operator));
}

/**
 * Lưới người dùng — ĐÃ MỞ KHÓA ở dot-63 (#85, mục 6).
 * `POST api/sysuser/GetSysUserPage` bằng JWT theo user thật + OrganizeId ở
 * mức request. Demo: total=6 user.
 * Caveat: action SSO gốc dùng `GetSatffVOListByOrgorKeyvalue` (không có
 * endpoint BaseAPI) — đường build là GetSysUserPage phân trang, shape khác,
 * BFF map lại field qua `normalizeSysUser` (loại userPassword/userSecretkey).
 */
export async function getSysUserPage(
  operator: OperatorModel,
  page: number,
  rows: number,
  keyword?: string,
): Promise<{ total: number; rows: SysUserRow[] }> {
  const token = await getUserToken(operator);
  const organizeId = requestOrganizeId(operator);
  const req = OLPaginationSchema(QueryParamsBaseSchema).parse({
    order: 'asc',
    sort: 'Account',
    offset: (page - 1) * rows,
    limit: rows,
    search: keyword ?? '',
    queryParams: { keyword: keyword ?? '' },
  });
  // dot-2283: rows bắt buộc mảng (spec ở BaseApiRowsSchema trên) —
  // rows null/thiếu kèm SUCCESS là lệch spec, ném BAD_SCHEMA để
  // route /api/quan-tri/nguoi-dung trả 502 / trang hiện ErrorState
  // tường minh thay lưới "0 người dùng" giả; [] thật (kể cả
  // total=0 hoặc trang vượt cuối) giữ nguyên.
  const res = await baseApi().post(
    '/api/sysuser/GetSysUserPage',
    envelope(req, BFF_APP_ID, organizeId),
    z.object({ total: z.number().int().nonnegative(), rows: BaseApiRowsSchema }),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return { total: res.total, rows: res.rows.map(normalizeSysUser) };
}

/**
 * Menu theo vai trò (nhánh non-root) — ĐÃ MỞ KHÓA ở dot-63 (#85, mục 4;
 * sửa luôn điểm dot-57 §4.3: trước đây KHÔNG kèm OrganizeId ở envelope).
 * `POST api/system/GetMenuList` bằng JWT theo user thật + OrganizeId.
 * Session BFF không có roleIdList nên tự enrich qua BuildLoginStatusOpr
 * khi cần. Demo: 88 node (trùng đúng 2×) — TRẢ NGUYÊN 88 node, BFF route
 * dedupe theo `id` → 44 distinct (xem `@/lib/menu-admin`).
 * Nhánh root (IsRoot) không có user để probe — KHÔNG build; trang chỉ hiện
 * nhánh non-root.
 */
export async function getMenuList(operator: OperatorModel): Promise<MenuNode[]> {
  const token = await getUserToken(operator);
  const organizeId = requestOrganizeId(operator);
  const full: OperatorModel =
    operator.roleIdList && operator.roleIdList.length > 0
      ? operator
      : await buildLoginStatusOpr(operator);
  const req = MenuAuthRequestSchema.parse({
    RoleIdList: full.roleIdList ?? [],
    IsRoot: full.isRoot ?? false,
    IsAdministrator: full.isAdministrator ?? false,
    UserId: requestUserId(full),
    ValidLimit: true,
  });
  const raw = await baseApi().post(
    '/api/system/GetMenuList',
    envelope(req, BFF_APP_ID, organizeId),
    BaseApiMenuRowsSchema,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return raw.map(normalizeMenuNode);
}

/**
 * Menu theo ứng dụng — ĐÃ MỞ KHÓA ở dot-63 (#85, mục 1/2/3), theo mẫu
 * dot-54 của web-cis (`getMenuListbyAppId`, JWT user token, OrganizeId ở
 * mức request, UserId GUID từ session). `menuAppId` là tham số, không
 * hardcode portal: His.SSO → 200 node / 27 root; CIS → 69 node / 10 root.
 * Caveat: service luôn loại subtree "Quan ly he thong" (15 dòng) — qua
 * BaseAPI không tắt được exclusion; trang hiển thị ghi rõ giới hạn này.
 */
export async function getMenuListbyAppId(
  operator: OperatorModel,
  menuAppId: string,
  validLimit = true,
): Promise<MenuNode[]> {
  const token = await getUserToken(operator);
  const organizeId = requestOrganizeId(operator);
  const req = MenuAuthRequestSchema.parse({
    UserId: requestUserId(operator),
    MenuAppId: menuAppId,
    ValidLimit: validLimit,
  });
  const raw = await baseApi().post(
    '/api/System/GetMenuListbyAppId',
    envelope(req, BFF_APP_ID, organizeId),
    BaseApiMenuRowsSchema,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return raw.map(normalizeMenuNode);
}

/**
 * Danh sách ứng dụng đã đăng ký — ĐÃ MỞ KHÓA ở dot-53 (#58).
 * - Gọi `POST api/system/GetRegAppList` bằng JWT theo user thật (không dùng
 *   token app): AuthCenter GetUserToken caller His.NextJS → HIS.BaseAPI.
 * - Envelope AppId = `His.NextJS` (app BFF đã đăng ký) — đúng body đã verify
 *   sống 2 lần ở vòng BFF-APP-REG (`{"AppId":"His.NextJS"}` → code 10000,
 *   12 app); `{}` → 40004 "AppId bắt buộc phải truyền".
 * - AuthAppVO (code vendor, Sys_Auth_App zt=1): AuthId, AppId, AppName,
 *   Domain, Host, AuthType (1=Web, 2=WebApi). Endpoint KHÔNG trả zt — service
 *   lọc zt=1 ở server (`GetByWhere(p => p.zt == "1")`) nên mọi dòng trả về
 *   đều là ứng dụng đang hoạt động; UI hiển thị đúng trạng thái đó, không bịa
 *   thêm cột zt.
 * - dot-2283: không nhánh Data=null (spec ở BaseApiRowsSchema) nên
 *   giữ schema mảng bắt buộc — null kèm SUCCESS fail-closed.
 */
export async function getRegAppList(operator: OperatorModel): Promise<RegApp[]> {
  const token = await getUserToken(operator);
  const raw = await baseApi().post(
    '/api/system/GetRegAppList',
    envelope('', BFF_APP_ID),
    BaseApiRowsSchema,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return raw.map(normalizeRegApp);
}

/** Menu theo ứng dụng (GetAppMenuList) — JWT-gated, chỉ dùng để PROBE. */
export async function getAppMenuList(operator: { userId?: string | null; roleIdList?: string[] | null; isRoot?: boolean; isAdministrator?: boolean; menuAppId?: string }) {
  const req = MenuAuthRequestSchema.parse({
    RoleIdList: operator.roleIdList ?? [],
    IsRoot: operator.isRoot ?? false,
    IsAdministrator: operator.isAdministrator ?? false,
    UserId: operator.userId ?? undefined,
    ValidLimit: true,
  });
  return baseApi().post('/api/system/GetAppMenuList', envelope({ ...req, MenuAppId: operator.menuAppId ?? baseApiAppId() }), BaseApiMenuRowsSchema);
}
