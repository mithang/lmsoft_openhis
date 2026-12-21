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
  SysUserVOSchema,
  SysUserVSchema,
} from '@his-next/shared-types';
import { z } from 'zod';
import { baseApiAppId, baseApiUrl } from './env';
import { getServiceToken, getUserToken } from './user-token';
import { dedupeMenuNodes, normalizeMenuNode, type MenuNode } from './menu';
import { extractCqfsItems, extractItemDetailsItems, type CqfsItem } from './cyfs-dictionary';
import { extractDepartmentItems } from './department-dictionary';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * BFF client gọi BaseAPI .NET THẬT (http://127.0.0.1:7001) — portal OR.
 * Sao theo mẫu web-sample (Phase 0), đổi AppId mặc định sang OR
 * (AppId đọc trong Newtouch.OR.Web/appsettings.json BusinessConfig.AppId="OR"; CheckPwd với AppId=OR sẽ verify live ở E2E vòng này — chưa từng verify trước đây).
 *
 * RANH GIỚI AUTH — đã verify live (BaseAPI có global AuthorizeFilter,
 * mọi controller mặc định yêu cầu JWT, trừ [AllowAnonymous]):
 *
 *  KHÔNG CẦN JWT (AllowAnonymous) — dùng được ngay:
 *  - POST api/login/CheckPwd {Request<LoginBO>} -> BusResult<SysUserVEntity>
 *  - POST api/system/GetMediUsageList {Request<DrugUsageRequest>} -> BusResult<DrugUsageEntity[]>
 *  - POST api/system/GetDrugFormulationUsageList {Request<string>} -> BusResult<DrugFormulationUsageVO[]>
 *
 *  CẦN JWT (401 "Xác thực token thất bại" khi không có Bearer) — ĐÃ MỞ KHÓA
 *  cho GetMenuListbyAppId ở dot-107 (#59, phần admin): BFF xin JWT theo user
 *  thật từ AuthCenter 8015 (`@/lib/user-token`, GetUserToken caller His.NextJS)
 *  rồi gọi kèm `Authorization: Bearer <token>` (xem getMenuListbyAppId dưới đây).
 *  Các hàm còn lại vẫn BLOCKED cho tới khi có vòng mở tương tự:
 *  - POST api/login/BuildLoginStatusOpr, GetUserInfo
 *  - POST api/organize/OrgList, GetsysDepartList
 *  - POST api/sysuser/GetSysUserPage, api/system/GetMenuList,
 *    api/system/GetAppMenuList
 *  BFF KHÔNG tự mint JWT (cần AppSecret), KHÔNG đoán credential. Các hàm
 *  JWT-gated dưới đây (trừ getMenuListbyAppId, đã mở ở dot-107) chỉ dùng để
 *  PROBE trạng thái thật (route /api/connection-status) — không bịa dữ liệu
 *  từ lỗi 401.
 *
 *  Wire format (verify live): response bọc
 *  {httpStatus, message, busData:{code,msg,data}, timeOut}; body camelCase;
 *  Timestamp PHẢI là ISO 8601.
 */
// dot-2115: rows passthrough (mảng object rỗng) còn trần — 1 dòng null/số/chuỗi/mảng lồng ném vỡ cả danh sách
// menu/ứng dụng/khoa, trong khi pagedRows (dot-2108/2114) đã lọc
// dòng object thật. Dòng gốc là entity object (List<SysModuleVO>/List<AuthAppVO>/List<SysDepartmentEntity>/List<SysItemExtendVO> (HIS.BaseAPI));
// lọc dòng rác, data không phải mảng vẫn fail-closed như cũ,
// bản .nullable() giữ nguyên null.
export const BaseApiRowsSchema = z
  .array(z.unknown())
  .transform((rows) =>
    rows.filter(
      (r): r is Record<string, unknown> =>
        !!r && typeof r === 'object' && !Array.isArray(r),
    ),
  );

// dot-2117: z.array(XSchema) strict còn trần ở BaseAPI — 1 dòng
// null/số/chuỗi/mảng lồng hoặc thiếu field bắt buộc (DrugUsage
// yfId/yfCode/yfmc, SysDepartment id, SysUserVO id/topOrganizeId/
// account) ném vỡ cả danh sách, trong khi BaseApiRowsSchema
// (dot-2115) đã lọc dòng rác cho passthrough. Backend HIS.BaseAPI
// trả List<DrugUsageEntity>/List<DrugFormulationUsageVO>/
// List<SysOrgVo>/List<SysDepartmentEntity> + rows List<SysUserVO>
// (SystemController/OrgServiceController/SysUserController) —
// dòng hợp lệ giữ nguyên output schema cũ (kể cả guard field
// dot-2077/2078), dòng rác bị bỏ, không bịa danh tính; data
// không phải mảng vẫn fail-closed, bản .nullable() giữ null.
export function baseApiTypedRows<T>(rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>) {
  return z.array(z.unknown()).transform((rows, ctx): T[] => {
    const valid = rows.flatMap((r) => {
      const parsed = rowSchema.safeParse(r);
      return parsed.success ? [parsed.data] : [];
    });
    // Mảng có dòng mà 0 dòng hợp lệ = lệch schema, fail-closed
    // như cũ thay vì rỗng giả (khóa bởi baseapi.test web-sample).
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
export const SysUserVORowsSchema = baseApiTypedRows(SysUserVOSchema);

let _client: ApiClient | null = null;
export function baseApi(): ApiClient {
  _client ??= new ApiClient({ baseUrl: baseApiUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _client;
}

function envelope<T>(data: T) {
  return { AppId: baseApiAppId(), Timestamp: formatDotNetTimestamp(), Data: data };
}

/** CheckPwd — AllowAnonymous. Password MD5 ở server (mật khẩu gốc không log/không lưu). */
export async function checkPwd(username: string, passwordPlain: string) {
  const md5 = createHash('md5').update(passwordPlain, 'utf8').digest('hex');
  const parsed = LoginBOSchema.parse({ Username: username, Password: md5 });
  return baseApi().post('/api/login/CheckPwd', envelope(parsed), SysUserVSchema);
}

/** Cách dùng thuốc — AllowAnonymous. Dữ liệu tham chiếu thật (OR không có luồng nghiệp vụ nào dùng tới — xem ROUTE-INVENTORY.md §0). */
export async function getMediUsageList(code?: string, yplx?: number) {
  // dot-1776: code toàn khoảng trắng gửi trần thành lọc mã '   ' -> 0 dòng;
  // yplx NaN/Infinity/lẻ qua runtime làm DTO số nguyên upstream lỗi.
  const cleanCode = code?.trim() ? code.trim() : undefined;
  const cleanYplx = yplx !== undefined && Number.isInteger(yplx) ? yplx : undefined;
  const req = DrugUsageRequestSchema.parse({ code: cleanCode, yplx: cleanYplx });
  return baseApi().post('/api/system/GetMediUsageList', envelope(req), DrugUsageRowsSchema);
}

/** Dạng bào chế ↔ cách dùng — AllowAnonymous (Data là string rỗng). */
export async function getDrugFormulationUsageList() {
  return baseApi().post('/api/system/GetDrugFormulationUsageList', envelope(''), DrugFormulationUsageRowsSchema);
}

/* ---- JWT-GATED (401 khi chưa có JWT — chỉ dùng để probe trạng thái thật) ---- */

export async function buildLoginStatusOpr(userId: string) {
  return baseApi().post('/api/login/BuildLoginStatusOpr', envelope(userId), OperatorModelSchema);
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

export async function getSysUserPage(page: number, rows: number, keyword?: string, operator?: SvcOperatorContext | null) {
  // dot-1776: bản sao ở baseapi còn lỗi dot-1768 đã sửa ở users.ts —
  // keyword toàn khoảng trắng gửi trần -> vendor Contains('   ') 0 dòng;
  // page/rows NaN/lẻ/<=0 qua runtime cho offset/limit không hợp lệ.
  const safePage = Number.isInteger(page) && page >= 1 ? page : 1;
  const safeRows = Number.isInteger(rows) && rows >= 1 ? rows : 1;
  const cleanKeyword = keyword?.trim() ?? '';
  const req = OLPaginationSchema(QueryParamsBaseSchema).parse({
    order: 'asc',
    sort: 'Account',
    offset: (safePage - 1) * safeRows,
    limit: safeRows,
    search: cleanKeyword,
    queryParams: { keyword: cleanKeyword },
  });
  return baseApi().post('/api/sysuser/GetSysUserPage', svcEnvelope(req, operator), z.object({ total: z.number().int().nonnegative(), rows: SysUserVORowsSchema.nullable().optional() }), await svcAuth(operator));
}

export async function getMenuList(operator: SvcOperatorContext) {
  const auth = await svcAuth(operator);
  // Session BFF chỉ có danh tính CheckPwd (không roleIdList): enrich vai trò
  // thật của người dùng đã đăng nhập qua BuildLoginStatusOpr bằng JWT dịch vụ
  // (mẫu web-sso dot-63), rồi mới xin menu theo vai trò — không menu giả.
  // dot-1776: roleIdList chỉ chứa khoảng trắng truthy/length>0 chặn enrich
  // vai trò thật rồi gửi role '   ' upstream; userId khoảng trắng qua ??
  // che userId thật (cùng lỗi dot-1763 ở getMenuListbyAppId, đường này sót).
  const cleanRoles = (roles?: string[] | null) =>
    [...new Set((roles ?? []).map((r) => r?.trim()).filter((r): r is string => !!r))];
  const operatorUserId = operator.userId?.trim() ? operator.userId.trim() : undefined;
  const full: SvcOperatorContext =
    cleanRoles(operator.roleIdList).length > 0
      ? operator
      : operatorUserId
        ? await baseApi().post('/api/login/BuildLoginStatusOpr', svcEnvelope(operatorUserId, operator), OperatorModelSchema, auth)
        : operator;
  const req = MenuAuthRequestSchema.parse({
    RoleIdList: cleanRoles(full.roleIdList),
    IsRoot: full.isRoot ?? false,
    IsAdministrator: full.isAdministrator ?? false,
    UserId: (full.userId?.trim() ? full.userId.trim() : undefined) ?? operatorUserId,
    ValidLimit: true,
  });
  return baseApi().post('/api/system/GetMenuList', svcEnvelope(req, operator), BaseApiRowsSchema, auth);
}

/**
 * Menu thật theo ứng dụng — ĐÃ MỞ KHÓA ở dot-107 (#59, phần admin).
 * - Gọi `POST api/System/GetMenuListbyAppId` bằng JWT theo user thật (không dùng
 *   token app): AuthCenter GetUserToken caller His.NextJS → HIS.BaseAPI.
 * - Controller bắt buộc `OrganizeId` ở mức request + `Data.UserId` — cả hai lấy
 *   từ session server-side của operator (CheckPwd đã verify), KHÔNG BAO GIỜ lấy
 *   UserId từ client/body request. Envelope AppId = AppId của portal này
 *   (`OR`/`PDS`, đọc từ env BASE_API_APP_ID qua baseApiAppId()).
 * - Đã probe sống 2026-12-13: OR → code 10000, 17 node, 3 nhóm gốc, 2 node mồ
 *   côi; PDS → code 10000, 93 node, 11 nhóm gốc, 0 node mồ côi; tất cả zt=1.
 *   Endpoint chỉ dùng được với user HospAdmin và trả toàn bộ module zt=1,
 *   KHÔNG lọc theo role — menu theo role cho user thường cần #62
 *   (BuildLoginStatusOpr → GetMenuList, chưa probe).
 * - Dedupe theo id (bài học dot-54: vendor trả trùng 2× ở một số portal).
 */
export async function getMenuListbyAppId(operator: OperatorModel): Promise<MenuNode[]> {
  const token = await getUserToken(operator);
  // dot-1763: userId toàn khoảng trắng qua ??/guard rỗng, gửi trần upstream.
  const userId = operator.userId?.trim() ?? '';
  if (!userId) throw new Error('Phiên đăng nhập thiếu mã người dùng');
  // dot-1750: trim-pick, org toàn khoảng trắng không che org thật.
  const organizeId = operator.topOrganizeId?.trim()
    ? operator.topOrganizeId.trim()
    : (operator.organizeId?.trim() ?? '');
  if (!organizeId) throw new Error('Phiên đăng nhập thiếu mã tổ chức');
  const req = MenuAuthRequestSchema.parse({
    UserId: userId,
    MenuAppId: baseApiAppId(),
    ValidLimit: true,
  });
  const raw = await baseApi().post(
    '/api/System/GetMenuListbyAppId',
    { AppId: baseApiAppId(), OrganizeId: organizeId, Timestamp: formatDotNetTimestamp(), Data: req },
    BaseApiRowsSchema,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return dedupeMenuNodes(raw.map(normalizeMenuNode));
}

/** Ứng dụng đã đăng ký (GetRegAppList) — JWT dịch vụ dot-160, envelope AppId His.NextJS (mẫu verify dot-53). */
export async function getRegAppList(operator?: SvcOperatorContext | null) {
  return baseApi().post('/api/system/GetRegAppList', svcEnvelope('', operator), BaseApiRowsSchema, await svcAuth(operator));
}

/**
 * dot-1418: dictionary SysItem Type='cqfs' thật cho nhãn cyfs (residual
 * dot-1403). BaseAPI `POST api/system/GetItemDetailsList` đã có sẵn
 * (SystemController -> SysConfigDmnService.GetItemDetailsList: zt='1',
 * OrganizeId in {'*', orgId}) — cùng nguồn top.clients.itemDetails gốc CIS
 * lọc Type='cqfs'; không cần backend mới, không seed.
 * Envelope đúng wire đã probe dot-121 (web-pds): {AppId:'His.NextJS',
 * OrganizeId, Timestamp}, KHÔNG field Data; thiếu OrganizeId upstream trả
 * lỗi nên org rỗng throw ngay tại BFF (không fallback org demo — dictionary
 * phải theo org của session). JWT dịch vụ dot-160 (svc-nextjs/app-token
 * His.NextJS -> HIS.BaseAPI). Chỉ trả mục cqfs ra ngoài, không lộ toàn bộ
 * dictionary xuống browser.
 */
export async function getCqfsDictionary(organizeId: string): Promise<CqfsItem[]> {
  const groups = await fetchItemDetailsGroups(organizeId);
  return extractCqfsItems(groups ?? []);
}

/**
 * dot-1556: dictionary SysItem Type='RelativeType' thật cho nhãn lxrgx
 * (quan hệ người liên hệ là mã Code gốc Sett bindSelect
 * itemDetails.getItems('RelativeType'), xem cyfs-dictionary.ts). Cùng
 * nguồn/envelope/JWT/org-session như cqfs dot-1418; chỉ trả mục
 * RelativeType ra ngoài, không lộ toàn bộ dictionary xuống browser.
 */
export async function getRelativeTypeDictionary(organizeId: string): Promise<CqfsItem[]> {
  const groups = await fetchItemDetailsGroups(organizeId);
  return extractItemDetailsItems(groups ?? [], 'RelativeType');
}

/**
 * dot-1623: danh mục khoa thật cho join ks/DeptCode -> Name. Cùng wire
 * getDepartList đã dùng trang chủ (envelope svcEnvelope Data='', JWT dịch
 * vụ dot-160) nhưng org CHỈ từ session (rỗng throw, không fallback demo
 * của svcOrganizeId) và lọc chặt organizeId thuộc org session vì vendor
 * GetList bỏ qua OrganizeId, trả khoa mọi org (probe web-base-web/hosp).
 * Chỉ trả {code, name}[] của org mình, không lộ khoa org khác.
 */
export async function getDepartmentDictionary(
  sessionOrgIds: readonly (string | null | undefined)[],
): Promise<CqfsItem[]> {
  const orgs = sessionOrgIds.filter(
    (o): o is string => typeof o === 'string' && o.trim() !== '',
  );
  if (orgs.length === 0) throw new Error('Phiên đăng nhập thiếu mã tổ chức');
  const rows = await baseApi().post(
    '/api/organize/GetsysDepartList',
    svcEnvelope('', { topOrganizeId: orgs[0] }),
    BaseApiRowsSchema.nullable(),
    await svcAuth({ topOrganizeId: orgs[0] }),
  );
  return extractDepartmentItems(rows ?? [], orgs);
}

/** Nhóm dictionary SysItem thô từ GetItemDetailsList (org session, không fallback demo). */
async function fetchItemDetailsGroups(organizeId: string) {
  const org = organizeId.trim();
  if (!org) throw new Error('Phiên đăng nhập thiếu mã tổ chức');
  return baseApi().post(
    '/api/system/GetItemDetailsList',
    { AppId: 'His.NextJS', OrganizeId: org, Timestamp: formatDotNetTimestamp() },
    BaseApiRowsSchema.nullable(),
    await svcAuth({ topOrganizeId: org }),
  );
}
