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

/**
 * BFF client gọi BaseAPI .NET THẬT (http://127.0.0.1:7001).
 *
 * RANH GIỚI AUTH — đã verify live 2026-12-11 (BaseAPI có global AuthorizeFilter,
 * Program.cs: mọi controller mặc định yêu cầu JWT, trừ [AllowAnonymous]):
 *
 *  KHÔNG CẦN JWT (AllowAnonymous) — dùng được ngay:
 *  - POST api/login/CheckPwd {Request<LoginBO>} -> BusResult<SysUserVEntity>
 *  - POST api/system/GetMediUsageList {Request<DrugUsageRequest>} -> BusResult<DrugUsageEntity[]> (43 dòng live)
 *  - POST api/system/GetDrugFormulationUsageList {Request<string>} -> BusResult<DrugFormulationUsageVO[]>
 *
 *  CẦN JWT (401 "Xác thực token thất bại" khi không có Bearer) — BLOCKED ở Phase 0:
 *  - POST api/login/BuildLoginStatusOpr, GetUserInfo
 *  - POST api/organize/OrgList, GetsysDepartList
 *  - POST api/sysuser/GetSysUserPage, api/system/GetMenuList, ...
 *  JWT do AuthCenter cấp (GetAppToken, port 8015/8016 — đang SHED) và cần app
 *  đã đăng ký + key (quyết định "internal-client credential source" của user
 *  đang chờ từ 2026-10-27). BFF Phase 0 KHÔNG tự mint JWT (cần AppSecret),
 *  KHÔNG đoán credential. Các hàm dưới vẫn giữ để P2 dùng khi có JWT.
 *
 *  Lưu ý wire format (verify live):
 *  - Response bọc: {httpStatus, message, busData:{code,msg,data}, timeOut}
 *    (lỗi 401 dùng PascalCase {HttpStatus, Message, BusData}).
 *  - Response body camelCase (System.Text.Json); request PascalCase vẫn được
 *    chấp nhận (binding không phân biệt hoa/thường).
 *  - Timestamp PHẢI là ISO 8601 ("yyyy-MM-dd HH:mm:ss" bị lỗi parse DateTime).
 */

// dot-2115/2117: rows passthrough + z.array(XSchema) strict còn trần
// ở web-sample (sót dot-2115) — 1 dòng null/số/chuỗi/mảng lồng hoặc
// thiếu field bắt buộc (DrugUsage yfId/yfCode/yfmc, SysDepartment
// id, SysUserVO id/topOrganizeId/account) ném vỡ cả danh sách.
// Backend HIS.BaseAPI trả List<SysModuleVO>/List<DrugUsageEntity>/
// List<DrugFormulationUsageVO>/List<SysOrgVo>/
// List<SysDepartmentEntity> + rows List<SysUserVO>
// (SystemController/OrgServiceController/SysUserController) —
// lọc dòng rác/dòng không qua schema, dòng hợp lệ giữ nguyên
// output cũ, không bịa danh tính; data không phải mảng vẫn
// fail-closed, bản .nullable() giữ null.
export const BaseApiRowsSchema = z
  .array(z.unknown())
  .transform((rows) =>
    rows.filter(
      (r): r is Record<string, unknown> =>
        !!r && typeof r === 'object' && !Array.isArray(r),
    ),
  );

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

/** Cách dùng thuốc — AllowAnonymous. */
export async function getMediUsageList(code?: string, yplx?: number) {
  const req = DrugUsageRequestSchema.parse({ code: code ?? undefined, yplx: yplx ?? undefined });
  return baseApi().post('/api/system/GetMediUsageList', envelope(req), DrugUsageRowsSchema);
}

/** Dạng bào chế ↔ cách dùng — AllowAnonymous (Data là string rỗng). */
export async function getDrugFormulationUsageList() {
  return baseApi().post('/api/system/GetDrugFormulationUsageList', envelope(''), DrugFormulationUsageRowsSchema);
}

/* ---- JWT-GATED (401 khi chưa có JWT — xem ghi chú đầu file) ---- */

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

export async function getOrgList() {
  return baseApi().post('/api/organize/OrgList', envelope(''), SysOrgVoRowsSchema);
}

export async function getDepartList() {
  return baseApi().post('/api/organize/GetsysDepartList', envelope(''), SysDepartmentRowsSchema);
}

export async function getSysUserPage(page: number, rows: number, keyword?: string) {
  const req = OLPaginationSchema(QueryParamsBaseSchema).parse({
    order: 'asc',
    sort: 'Account',
    offset: (page - 1) * rows,
    limit: rows,
    search: keyword ?? '',
    queryParams: { keyword: keyword ?? '' },
  });
  return baseApi().post('/api/sysuser/GetSysUserPage', envelope(req), z.object({ total: z.number().int().nonnegative(), rows: SysUserVORowsSchema.nullable().optional() }));
}

export async function getMenuList(operator: { userId?: string | null; roleIdList?: string[] | null; isRoot?: boolean; isAdministrator?: boolean }) {
  const req = MenuAuthRequestSchema.parse({
    RoleIdList: operator.roleIdList ?? [],
    IsRoot: operator.isRoot ?? false,
    IsAdministrator: operator.isAdministrator ?? false,
    UserId: operator.userId ?? undefined,
    ValidLimit: true,
  });
  // SysModuleVO chưa kiểm chứng field -> rows object passthrough đã lọc dòng rác (dot-2117).
  return baseApi().post('/api/system/GetMenuList', envelope(req), BaseApiRowsSchema);
}
