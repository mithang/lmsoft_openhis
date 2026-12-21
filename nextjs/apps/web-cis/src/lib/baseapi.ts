import { createHash } from 'node:crypto';
import { ApiClient, ApiError } from '@his-next/api-client';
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
import { normalizeMenuNode, type MenuNode } from './menu';
import { sessionOrgCode } from './session-org';
import { firstNonBlank } from './text-normalize';
import { sysUserUpstreamRows } from './users-page';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * BFF client gọi BaseAPI .NET THẬT (http://127.0.0.1:7001) — portal CIS.
 * Sao theo mẫu web-pds (đợt 3), đổi AppId mặc định sang CIS
 * (AppId đọc trong Newtouch.CIS.Web/appsettings.json BusinessConfig.AppId="CIS"; CheckPwd với AppId=CIS sẽ verify live ở E2E vòng này — chưa từng verify trước đây).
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
 *  cho GetMenuListbyAppId ở dot-54 (#59, phần admin): BFF xin JWT theo user
 *  thật từ AuthCenter 8015 (`@/lib/user-token`, GetUserToken caller His.NextJS)
 *  rồi gọi kèm `Authorization: Bearer <token>` (xem getMenuListbyAppId dưới đây).
 *  Các hàm còn lại vẫn BLOCKED cho tới khi có vòng mở tương tự:
 *  - POST api/login/BuildLoginStatusOpr, GetUserInfo
 *  - POST api/organize/OrgList, GetsysDepartList
 *  - POST api/sysuser/GetSysUserPage, api/system/GetMenuList,
 *    api/system/GetAppMenuList
 *
 *  Wire format (verify live): response bọc
 *  {httpStatus, message, busData:{code,msg,data}, timeOut}; body camelCase;
 *  Timestamp PHẢI là ISO 8601.
 */
// dot-2115: rows passthrough (mảng object rỗng) còn trần — 1 dòng null/số/chuỗi/mảng lồng ném vỡ cả danh sách
// menu/ứng dụng/khoa, trong khi pagedRows (dot-2108/2114) đã lọc
// dòng object thật. Dòng gốc là entity object (List<SysModuleVO>/List<AuthAppVO> (HIS.BaseAPI SystemController));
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
  // dot-1607: username đệm trim ở tầng lib như route; mật khẩu nguyên văn.
  const parsed = LoginBOSchema.parse({ Username: username.trim(), Password: md5 });
  return baseApi().post('/api/login/CheckPwd', envelope(parsed), SysUserVSchema);
}

/** Cách dùng thuốc — AllowAnonymous. Dữ liệu tham chiếu thật (CIS dùng cách dùng thuốc khi kê đơn ngoại trú — xem ROUTE-INVENTORY.md §0). */
export async function getMediUsageList(code?: string, yplx?: number) {
  // dot-1607: code đệm trim/trắng bỏ, yplx không hữu hạn bỏ như thiếu.
  const req = DrugUsageRequestSchema.parse({
    code: firstNonBlank(code) || undefined,
    // dot-1619: yplx thập phân/âm/0 không phải mã loại thuốc, bỏ như thiếu.
    yplx:
      typeof yplx === 'number' && Number.isInteger(yplx) && yplx > 0 ? yplx : undefined,
  });
  return baseApi().post('/api/system/GetMediUsageList', envelope(req), DrugUsageRowsSchema);
}

/** Dạng bào chế ↔ cách dùng — AllowAnonymous (Data là string rỗng). */
export async function getDrugFormulationUsageList() {
  return baseApi().post('/api/system/GetDrugFormulationUsageList', envelope(''), DrugFormulationUsageRowsSchema);
}

/* ---- JWT-GATED (401 khi chưa có JWT) ----
 * Các hàm dưới đây (trừ getMenuListbyAppId, đã mở ở dot-54) chỉ dùng để
 * PROBE trạng thái thật (route /api/connection-status) — không bịa dữ liệu
 * từ lỗi 401. BFF KHÔNG tự mint JWT (cần AppSecret), KHÔNG đoán credential. */

export async function buildLoginStatusOpr(userId: string) {
  // dot-1619: userId trắng không gọi upstream với mã rỗng.
  const clean = userId.trim();
  if (!clean) throw new Error('Phiên đăng nhập thiếu mã người dùng');
  return baseApi().post('/api/login/BuildLoginStatusOpr', envelope(clean), OperatorModelSchema);
}

/** Payload GetUserInfo có thông tin user thật (dot-1696): verify
 * dot-1662 còn true/'null'/[null]/{a:null} được coi token hiệu lực
 * dù không mang danh tính nào. Đệ quy: chỉ chuỗi có nội dung (không
 * 'false'/'0'/'null'/'undefined'/'[]'/'{}'), số hữu hạn khác 0,
 * mảng/object có ít nhất 1 giá trị thật mới tính; boolean không
 * phải thông tin user.
 * dot-1713 (verify dot-1696 §6): '0.0' và {code:0,msg:'ok'} còn
 * true — chuỗi 0 dạng thập phân/khoa học, 'true'/'NaN'/'Infinity',
 * chuỗi JSON rỗng ngữ nghĩa ('[null]') cũng không phải danh tính;
 * khóa trạng thái envelope (code/msg/message/success) không tự
 * tính là thông tin user, nhưng data/userId thật kèm theo vẫn tính.
 * Chuỗi mã toàn số 0 nguyên ('000000') giữ nguyên là mã thật.
 * dot-1727: chuỗi JSON mã hoá hai lớp ('"null"'/'"[null]"') và
 * envelope chỉ khóa trạng thái dạng khác (status/state/errcode/
 * errmsg/errorCode/errorMessage/isSuccess) còn true cùng lý do;
 * xét theo nội dung đã parse, khóa trạng thái không tự là danh
 * tính — userId/data thật kèm theo (kể cả '"000000"') vẫn tính.
 * dot-1732: envelope lỗi/kết quả dạng khác ({error:'invalid
 * token'}/{result:'ok'}/{error_code:0}/{retCode:0}/{statusCode:
 * 200}/khóa đệm ' code ') và chuỗi trạng thái trần 'ok'/'success'
 * còn true cùng lý do. Khóa so sau trim + bỏ '_/-'/khoảng trắng;
 * khóa lưỡng nghĩa (result/ok/authenticated...) chỉ là trạng thái
 * khi giá trị nguyên thuỷ — {result:{userId}} vẫn là danh tính. */
export function hasUserInfoPayload(raw: unknown): boolean {
  if (typeof raw === 'string') {
    const text = raw.trim().toLowerCase();
    if (
      [
        '',
        'false',
        'true',
        '0',
        'null',
        'undefined',
        'nan',
        'infinity',
        '-infinity',
        '+infinity',
        '[]',
        '{}',
        'ok',
        'success',
        'successful',
        // dot-1743 (residual verify dot-1727 §5): '+0'/'-0' là số 0,
        // không phải mã; '000000' không chạm nhánh này.
        '+0',
        '-0',
        // dot-1743 (verify dot-1732 §5): chuỗi trạng thái trần khác.
        'done',
        'valid',
        'authenticated',
        'authorized',
      ].includes(text)
    ) {
      return false;
    }
    // 0 thập phân/khoa học ('0.0'/'-0.00'/'.0'/'0e5') là số 0,
    // không phải mã; '000000' không có '.'/e nên không chạm nhánh này.
    if (
      /[.]|[eE]/.test(text) &&
      /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(text) &&
      Number(text) === 0
    ) {
      return false;
    }
    // Chuỗi JSON ('[null]'/'{"code":0,"msg":"ok"}', dot-1727 thêm
    // mã hoá hai lớp '"null"'/'"[null]"') xét theo nội dung đã
    // parse như payload thật; parse hỏng thì giữ là chuỗi có nội
    // dung như cũ.
    // dot-1743: ngoặc đơn một lớp ("'null'"/"'true'") xét nội dung
    // như ngoặc kép hai lớp dot-1727; "'000000'" vẫn là mã thật.
    if (text.startsWith("'") && text.endsWith("'") && text.length > 1) {
      return hasUserInfoPayload(raw.trim().slice(1, -1));
    }
    if (
      text.startsWith('[') ||
      text.startsWith('{') ||
      text.startsWith('"')
    ) {
      try {
        return hasUserInfoPayload(JSON.parse(raw.trim()));
      } catch {
        return true;
      }
    }
    return true;
  }
  if (typeof raw === 'number') return Number.isFinite(raw) && raw !== 0;
  if (Array.isArray(raw)) return raw.some(hasUserInfoPayload);
  if (raw !== null && typeof raw === 'object') {
    // dot-1732: khóa đệm/gạch dưới (' code '/'error_code'/
    // 'is_success') từng lọt danh sách trạng thái nguyên văn.
    const normKey = (key: string) =>
      key.trim().toLowerCase().replace(/[\s_-]+/g, '');
    const alwaysStatus = [
      'code',
      'msg',
      'message',
      'success',
      'issuccess',
      'status',
      'state',
      'errcode',
      'errmsg',
      'errorcode',
      'errormessage',
      'error',
      'errors',
      'err',
      'resultcode',
      'resultmessage',
      'retcode',
      'retmsg',
      'retmessage',
      'statuscode',
      // dot-1743 (verify dot-1732 §5): {successFlag:1} chỉ trạng thái.
      'successflag',
    ];
    // Khóa lưỡng nghĩa: giá trị nguyên thuỷ là trạng thái
    // ({result:'ok'}/{authenticated:1}), object lồng nhau có thể
    // chứa danh tính thật ({result:{userId}}) nên xét đệ quy.
    const primitiveStatus = [
      'result',
      'ret',
      'ok',
      'valid',
      'isvalid',
      'authenticated',
      'isauthenticated',
      'authorized',
      'isauthorized',
    ];
    return Object.entries(raw)
      .filter(([key, value]) => {
        const k = normKey(key);
        if (alwaysStatus.includes(k)) return false;
        if (
          primitiveStatus.includes(k) &&
          (value === null || typeof value !== 'object')
        ) {
          return false;
        }
        return true;
      })
      .some(([, value]) => hasUserInfoPayload(value));
  }
  return false;
}

export async function getUserInfoByToken(accessToken: string): Promise<boolean> {
  // dot-1607: token trắng = không có token, không gọi upstream; đệm trim.
  const token = accessToken.trim();
  if (!token) return false;
  try {
    const raw = await baseApi().post('/api/login/GetUserInfo', envelope({ access_token: token }), z.unknown());
    // dot-1652/1662/1696: payload rỗng ngữ nghĩa (false/''/0/'null'/
    // [null]/{a:null}/true) không phải thông tin user thật.
    return hasUserInfoPayload(raw);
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

/** dot-1578: top trắng lùi organize/demo, mã đệm trim (sessionOrgCode). */
export function svcOrganizeId(operator?: SvcOperatorContext | null): string {
  return sessionOrgCode(operator) || SVC_DEMO_ORGANIZE_ID;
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
 * dot-2208 partial-fix161: trang người dùng phía trang chủ/probe
 * (getSysUserPage) fail-closed như lib/users.ts dot-2197, thay
 * safeCount đọc/nâng total + SysUserVORowsSchema lọc lặng dòng
 * thiếu danh tính + rows thiếu hẳn thành rỗng giả.
 * Spec: HIS.BaseAPI SysUserController:28-31 trả
 * BusResult<PageResponseRow<List<SysUserVO>>>; PageResponse.total
 * là `int`, rows nullable (PageResponse.cs:5,15); service
 * SysUserDmnService.cs:56-78 -> GetJoinOrderbyPageList
 * (BaseDmnService.cs:276-286) ToPageListAsync(PageIndexOffset,
 * limit, total) nên cửa sổ rows xác định duy nhất (kiểm bởi
 * sysUserUpstreamRows, lib/users-page.ts). SysUserVEntity
 * Id/TopOrganizeId/Account [Required] (SysUserVEntity.cs:19-32)
 * nên dòng thiếu danh tính là lệch spec, không lọc lặng; field
 * nullable (gh/name/departmentCode/departmentName/locked/zt) giữ
 * guard SysUserVOSchema cũ. rows=null chỉ hợp lệ khi total=0,
 * rỗng thật []/0 và trang vượt cuối []/total>0 giữ nguyên.
 */
const SysUserPageSchema = z.object({
  total: z.number().refine((v) => Number.isSafeInteger(v) && v >= 0),
  rows: z.array(z.unknown()).nullable(),
});

export function sysUserPageResult(
  page: unknown,
  offset: number,
  limit: number,
): { total: number; rows: z.infer<typeof SysUserVOSchema>[] } | null {
  const rawRows = sysUserUpstreamRows(page, offset, limit);
  if (rawRows === null) return null;
  const rows: z.infer<typeof SysUserVOSchema>[] = [];
  for (const row of rawRows) {
    const parsed = SysUserVOSchema.safeParse(row);
    if (!parsed.success) return null;
    rows.push(parsed.data);
  }
  return { total: (page as { total: number }).total, rows };
}

export async function getSysUserPage(page: number, rows: number, keyword?: string, operator?: SvcOperatorContext | null) {
  // dot-1607: page/rows thập phân/NaN/Infinity từng cho offset/limit
  // thập phân/NaN gửi upstream; keyword đệm/trắng trim.
  const safeRows = Number.isFinite(rows) ? Math.max(1, Math.trunc(rows)) : 1;
  const safePage = Number.isFinite(page) ? Math.max(1, Math.trunc(page)) : 1;
  const kw = firstNonBlank(keyword);
  const offset = (safePage - 1) * safeRows;
  const req = OLPaginationSchema(QueryParamsBaseSchema).parse({
    order: 'asc',
    sort: 'Account',
    offset,
    limit: safeRows,
    search: kw,
    queryParams: { keyword: kw },
  });
  const resultPage = await baseApi().post(
    '/api/sysuser/GetSysUserPage',
    svcEnvelope(req, operator),
    SysUserPageSchema,
    await svcAuth(operator),
  );
  const result = sysUserPageResult(resultPage, offset, safeRows);
  if (result === null) {
    throw new ApiError('Dữ liệu người dùng từ máy chủ không đúng định dạng', {
      code: 'UPSTREAM_SHAPE',
      status: 502,
    });
  }
  return result;
}

/** Danh sách mã vai trò chuẩn hoá (dot-1619): đệm trim, trắng bỏ,
 * trùng bỏ — role ['   '] từng chặn enrich BuildLoginStatusOpr và
 * gửi vai trò trắng lên GetMenuList nên menu rỗng. */
export function normalizeRoleIdList(
  roles: readonly (string | number | null | undefined)[] | null | undefined,
): string[] {
  // dot-1652: role id số (kiểu thật vendor hay trả int) từng vỡ
  // .trim() cả menu; NaN/Infinity không phải mã vai trò.
  return [
    ...new Set(
      (roles ?? [])
        .map((r) =>
          typeof r === 'number'
            ? Number.isFinite(r)
              ? String(r)
              : ''
            : (r ?? '').trim(),
        )
        .filter((r) => r !== ''),
    ),
  ];
}

export async function getMenuList(operator: SvcOperatorContext) {
  const auth = await svcAuth(operator);
  // Session BFF chỉ có danh tính CheckPwd (không roleIdList): enrich vai trò
  // thật của người dùng đã đăng nhập qua BuildLoginStatusOpr bằng JWT dịch vụ
  // (mẫu web-sso dot-63), rồi mới xin menu theo vai trò — không menu giả.
  // dot-1578: userId trắng không gọi BuildLoginStatusOpr('   ') và
  // không chặn fallback; mã đệm trim trước khi gửi upstream.
  const operatorUserId = firstNonBlank(operator.userId);
  const full: SvcOperatorContext =
    normalizeRoleIdList(operator.roleIdList).length > 0
      ? operator
      : operatorUserId
        ? await baseApi().post('/api/login/BuildLoginStatusOpr', svcEnvelope(operatorUserId, operator), OperatorModelSchema, auth)
        : operator;
  const req = MenuAuthRequestSchema.parse({
    RoleIdList: normalizeRoleIdList(full.roleIdList),
    IsRoot: full.isRoot ?? false,
    IsAdministrator: full.isAdministrator ?? false,
    UserId: firstNonBlank(full.userId, operator.userId) || undefined,
    ValidLimit: true,
  });
  return baseApi().post('/api/system/GetMenuList', svcEnvelope(req, operator), BaseApiRowsSchema, auth);
}

/**
 * Menu thật theo ứng dụng — ĐÃ MỞ KHÓA ở dot-54 (#59, phần admin).
 * - Gọi `POST api/System/GetMenuListbyAppId` bằng JWT theo user thật (không dùng
 *   token app): AuthCenter GetUserToken caller His.NextJS → HIS.BaseAPI.
 * - Controller bắt buộc `OrganizeId` ở mức request + `Data.UserId` — cả hai lấy
 *   từ session server-side của operator (CheckPwd đã verify), KHÔNG BAO GIỜ lấy
 *   UserId từ client/body request. Envelope AppId = AppId của portal này
 *   (`CIS`/`EMR`, đọc từ env BASE_API_APP_ID qua baseApiAppId()).
 * - Đã probe sống 2026-12-13: CIS → code 10000, 69 node; EMR → code 10000,
 *   17 node; tất cả zt=1. Endpoint chỉ dùng được với user HospAdmin và trả
 *   toàn bộ module zt=1, KHÔNG lọc theo role — menu theo role cho user thường
 *   cần #62 (BuildLoginStatusOpr → GetMenuList, chưa probe).
 */
export async function getMenuListbyAppId(operator: OperatorModel): Promise<MenuNode[]> {
  const token = await getUserToken(operator);
  // dot-1578: mã trắng coi như thiếu (trước đây '   ' qua được kiểm
  // tra !userId/!organizeId rồi gửi nguyên văn), mã đệm trim, top
  // trắng lùi organizeId.
  const userId = firstNonBlank(operator.userId);
  if (!userId) throw new Error('Phiên đăng nhập thiếu mã người dùng');
  const organizeId = sessionOrgCode(operator);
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
  return raw.map(normalizeMenuNode);
}

/** Ứng dụng đã đăng ký (GetRegAppList) — JWT dịch vụ dot-160, envelope AppId His.NextJS (mẫu verify dot-53). */
export async function getRegAppList(operator?: SvcOperatorContext | null) {
  return baseApi().post('/api/system/GetRegAppList', svcEnvelope('', operator), BaseApiRowsSchema, await svcAuth(operator));
}
