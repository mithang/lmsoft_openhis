/**
 * Client gọi BaseAPI .NET THẬT từ app mobile — dùng chung `@his-next/api-client`
 * với Web (cùng envelope, cùng error mapping, cùng Zod schema từ shared-types).
 *
 * Khác Web: mobile KHÔNG có BFF (không có server Next.js đi kèm) nên gọi thẳng
 * BaseAPI. Vì vậy chỉ gọi được endpoint AllowAnonymous; mọi endpoint cần JWT
 * đều trả 401 — các hàm JWT-gated dưới đây chỉ dùng để PROBE trạng thái thật
 * (màn "Trạng thái kết nối"), không bịa dữ liệu từ lỗi 401.
 *
 * RANH GIỚI AUTH — đã verify live (BaseAPI có global AuthorizeFilter,
 * mọi controller mặc định yêu cầu JWT, trừ [AllowAnonymous]):
 *  KHÔNG CẦN JWT — dùng được ngay:
 *  - POST api/login/CheckPwd {Request<LoginBO>} -> BusResult<SysUserVEntity>
 *  - POST api/system/GetMediUsageList {Request<DrugUsageRequest>} -> BusResult<DrugUsageEntity[]>
 *  - POST api/system/GetDrugFormulationUsageList {Request<string>} -> BusResult<DrugFormulationUsageVO[]>
 *  CẦN JWT (401 "Xác thực token thất bại" khi không có Bearer) — BLOCKED-MOBILE-TOKEN:
 *  - POST api/login/BuildLoginStatusOpr, GetUserInfo
 *  - POST api/organize/OrgList, GetsysDepartList
 *  - POST api/sysuser/GetSysUserPage, api/system/GetMenuList, ...
 *  dot-160: JWT phía web ĐÃ mở (2026-12-13) nhưng chỉ ở BFF máy chủ — BFF giữ
 *  credential svc-nextjs + gọi AuthCenter GetAppToken (AppId His.NextJS), token
 *  không ra browser. App mobile không có máy chủ, không nhúng secret dịch vụ,
 *  không có cookie phiên SSO để gọi BFF, danh tính CheckPwd không có chữ ký
 *  trình cho BFF. Chờ quyết kiến trúc token mobile/F-API-01 (endpoint backend
 *  cấp token ngắn hạn sau đăng nhập đã xác minh). App KHÔNG tự mint JWT.
 *
 * Wire format (verify live 2026-12-11): response bọc
 * {httpStatus, message, busData:{code,msg,data}, timeOut}; body camelCase;
 * Timestamp PHẢI là ISO 8601.
 */
import { ApiClient, ApiError } from '@his-next/api-client';
import {
  DrugFormulationUsageSchema,
  DrugUsageRequestSchema,
  DrugUsageSchema,
  formatDotNetTimestamp,
  LoginBOSchema,
  SysUserVOSchema,
  SysUserVSchema,
} from '@his-next/shared-types';
import { z } from 'zod';
import { baseApiAppId, baseApiUrl } from './env';
import { md5 } from './md5';

// dot-2115: rows passthrough (mảng object rỗng) còn trần — 1 dòng null/số/chuỗi/mảng lồng ném vỡ cả danh sách
// menu/ứng dụng/khoa, trong khi pagedRows (dot-2108/2114) đã lọc
// dòng object thật. Dòng gốc là entity object (List<SysModuleVO>/List<SysOrgVo>/List<SysDepartmentEntity> + rows SysUserV (HIS.BaseAPI));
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
// yfId/yfCode/yfmc) ném vỡ cả danh sách, trong khi
// BaseApiRowsSchema (dot-2115) đã lọc dòng rác cho passthrough.
// Backend HIS.BaseAPI trả List<DrugUsageEntity>/
// List<DrugFormulationUsageVO> (SystemController) —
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


// dot-2284 (verify276 partial-fix236, mẫu web-or dot-2261..
// web-base-web dot-2276): probeSysUserPage còn
// rows nullable/optional (BaseApiRowsSchema) + lọc dòng rác lặng
// nên rows=null/thiếu/dòng {} thành probe "ok" giả ở
// connection.ts (runProbe bắt lỗi -> blocked/error tường minh,
// đường 401 JWT-gated không đổi). Spec .NET trực tiếp:
// SysUserController.GetPagintionUserListAsync (Newtouch.HIS.SSO/
// HIS.BaseAPI/Controllers/SysUserController.cs:28-31) SUCCESS vô
// điều kiện BusResult<PageResponseRow<List<SysUserVO>>>; service
// SysUserDmnService.GetPagintionUserList (Newtouch.HIS.Center/
// NewtouchHIS.Base.DomainService/SysUser/SysUserDmnService.cs:
// 24,56-78) dựng new SysUserVO qua GetJoinOrderbyPageList
// (BaseDmnService.cs:276-285, PageIndexOffset cs:367-374) nên
// rows luôn mảng đúng slice (rỗng thật []+total 0, trang vượt
// cuối []+total>0), không null/thiếu. Danh tính
// id/topOrganizeId/account từ bảng chính a (cs:60-62),
// [Required] (SysUserVEntity.cs:19-20,25-26,31-32) -> không
// trắng; KHÔNG siết ngoài danh tính: gh/name/departmentCode/
// organizeId từ c, departmentName từ d qua LEFT JOIN (cs:57),
// organizeName có thể null (cs:74-77), zt/languageType/locked
// nullable live — giữ guard SysUserVOSchema nguyên trạng.
// Khác web: mobile probe cố định offset 0/limit 5, không có
// caller phân trang; factory vẫn nhận offset/limit để khóa
// đúng cửa sổ đã gửi và test trang vượt cuối.
const sysUserIdentityStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'field danh tính người dùng không được trắng');
export const SysUserVORowsSchema = z.array(
  SysUserVOSchema.extend({
    id: sysUserIdentityStr,
    topOrganizeId: sysUserIdentityStr,
    account: sysUserIdentityStr,
  }),
);

/**
 * dot-2284: total C# int (safe-int nonnegative), rows bắt buộc
 * đúng slice PageIndexOffset của cửa sổ offset/limit đã gửi;
 * lệch spec fail-closed thay probe ok giả. offset/limit ngoài
 * safe-int fail tường minh, không đoán cửa sổ.
 */
export function SysUserSvcPageSchema(offset: number, limit: number) {
  return z
    .object({
      total: z.number().int().nonnegative().refine(Number.isSafeInteger),
      rows: SysUserVORowsSchema,
    })
    .superRefine((data, ctx) => {
      if (
        !Number.isSafeInteger(offset) ||
        offset < 0 ||
        !Number.isSafeInteger(limit) ||
        limit < 1
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Tham số phân trang người dùng không hợp lệ',
        });
        return;
      }
      const pageIndex = offset > 0 ? Math.floor(offset / limit) + 1 : 1;
      const expected = Math.min(limit, Math.max(0, data.total - (pageIndex - 1) * limit));
      if (data.rows.length !== expected) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['rows'],
          message: `rows.length ${data.rows.length} lệch total ${data.total} ở offset ${offset}/limit ${limit}`,
        });
      }
    });
}

let _client: ApiClient | null = null;

export function baseApi(): ApiClient {
  _client ??= new ApiClient({ baseUrl: baseApiUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _client;
}

function envelope<T>(data: T) {
  return { AppId: baseApiAppId(), Timestamp: formatDotNetTimestamp(), Data: data };
}

/**
 * Bọc mọi gọi BaseAPI (dot-468, không đổi endpoint/payload/auth):
 * - ApiClient dùng chung ném ApiError message "HTTP <mã>" cho HTTP non-2xx —
 *   đổi thành tiếng Việt, giữ nguyên code/status/retryable để probe trạng
 *   thái (connection.ts) vẫn phân biệt được 401 bị chặn.
 * - Envelope code 10000 nhưng data null/thiếu (BusResultSchema cho phép
 *   data nullable) KHÔNG phải thành công/rỗng thật — fail-closed tiếng
 *   Việt, tránh probe báo "Hoạt động", danh sách báo rỗng giả, login vào
 *   danh tính rỗng.
 */
// dot-2082: ZodType<T, Def, unknown> để T là OUTPUT sau transform guard
// shared-types (mẫu ApiClient.post dot-2081); ZodType<T> cũ suy T thành input.
async function postBaseChecked<T>(path: string, body: unknown, dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>): Promise<T> {
  let data: T;
  try {
    data = await baseApi().post(path, body, dataSchema);
  } catch (e) {
    if (e instanceof ApiError && /^HTTP \d+$/.test(e.message.trim())) {
      throw new ApiError(`Máy chủ phản hồi lỗi (mã ${e.status ?? e.message.replace('HTTP ', '')}), vui lòng thử lại`, {
        code: e.code,
        status: e.status,
        traceId: e.traceId,
        retryable: e.retryable,
      });
    }
    throw e;
  }
  if (data === null || data === undefined) {
    throw new ApiError('Dữ liệu trả về không đúng định dạng, vui lòng thử lại', {
      code: 'BAD_SCHEMA',
    });
  }
  return data;
}

/** Danh tính CheckPwd phải đủ id/account/topOrganizeId mới coi là đăng nhập. */
export function assertVerifiedIdentity<T extends { id: string; account: string; topOrganizeId: string }>(
  user: T | null | undefined,
): T {
  if (
    !user ||
    typeof user.id !== 'string' ||
    typeof user.account !== 'string' ||
    typeof user.topOrganizeId !== 'string' ||
    !user.id.trim() ||
    !user.account.trim() ||
    !user.topOrganizeId.trim()
  ) {
    throw new Error('Đăng nhập thất bại — hệ thống không xác nhận danh tính, vui lòng thử lại');
  }
  // dot-1618: trả bản đã trim — id/account/topOrganizeId khoảng trắng
  // quanh từ server trước đây lưu nguyên vào session rồi gửi nguyên làm
  // OrganizeId cho Sett.API thành rỗng giả. Field khác giữ nguyên.
  return {
    ...user,
    id: user.id.trim(),
    account: user.account.trim(),
    topOrganizeId: user.topOrganizeId.trim(),
  };
}

/** CheckPwd — AllowAnonymous. Password MD5 ở client (mật khẩu gốc không log/không lưu). */
export async function checkPwd(username: string, passwordPlain: string) {
  // dot-1618: username khoảng trắng quanh trim như form/auth đã làm;
  // toàn khoảng trắng chặn tại client bằng tiếng Việt, KHÔNG gửi lên
  // server thành 1 lần đăng nhập sai (đếm khóa tài khoản). Mật khẩu
  // giữ nguyên từng ký tự (khoảng trắng có thể là một phần mật khẩu).
  const account = typeof username === 'string' ? username.trim() : '';
  if (account === '') {
    throw new Error('Tên đăng nhập là bắt buộc, vui lòng nhập lại');
  }
  const parsed = LoginBOSchema.parse({ Username: account, Password: md5(passwordPlain) });
  const user = await postBaseChecked('/api/login/CheckPwd', envelope(parsed), SysUserVSchema);
  return assertVerifiedIdentity(user);
}

/** Cách dùng thuốc — AllowAnonymous. Dữ liệu tham chiếu thật. */
export async function getMediUsageList(code?: string, yplx?: number) {
  // dot-1618: code khoảng trắng quanh trim, toàn khoảng trắng bỏ lọc
  // như ô nhập thuốc đã làm (gửi nguyên thành rỗng giả); yplx thập
  // phân/vô cực fail-closed tiếng Việt thay vì ZodError tiếng Anh.
  const trimmedCode = typeof code === 'string' ? code.trim() : '';
  if (yplx !== undefined && !Number.isInteger(yplx)) {
    throw new Error('Loại thuốc không hợp lệ, vui lòng thử lại');
  }
  const req = DrugUsageRequestSchema.parse({
    code: trimmedCode === '' ? undefined : trimmedCode,
    yplx: yplx ?? undefined,
  });
  return postBaseChecked('/api/system/GetMediUsageList', envelope(req), DrugUsageRowsSchema);
}

/** Dạng bào chế ↔ cách dùng — AllowAnonymous (Data là string rỗng). */
export async function getDrugFormulationUsageList() {
  return postBaseChecked(
    '/api/system/GetDrugFormulationUsageList',
    envelope(''),
    DrugFormulationUsageRowsSchema,
  );
}

/* ---- JWT-GATED (401 khi chưa có JWT — chỉ dùng để probe trạng thái thật) ---- */

export async function probeMenuList() {
  return postBaseChecked(
    '/api/system/GetMenuList',
    envelope({ RoleIdList: [], IsRoot: false, IsAdministrator: false, ValidLimit: true }),
    BaseApiRowsSchema,
  );
}

export async function probeOrgList() {
  return postBaseChecked('/api/organize/OrgList', envelope(''), BaseApiRowsSchema);
}

export async function probeDepartList() {
  return postBaseChecked(
    '/api/organize/GetsysDepartList',
    envelope(''),
    BaseApiRowsSchema,
  );
}

export async function probeSysUserPage() {
  return postBaseChecked(
    '/api/sysuser/GetSysUserPage',
    envelope({
      order: 'asc',
      sort: 'Account',
      offset: 0,
      limit: 5,
      search: '',
      queryParams: { keyword: '' },
    }),
    SysUserSvcPageSchema(0, 5),
  );
}
