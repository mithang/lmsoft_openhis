import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiError } from '@his-next/api-client';
import { formatDotNetTimestamp } from '@his-next/shared-types';
import type { OperatorModel } from '@his-next/shared-types';
import { baseApi } from './baseapi';
import { getSession, SESSION_COOKIE } from './session';
import { BFF_APP_ID, getUserToken } from './user-token';

/**
 * Bảng người dùng chỉ-đọc — dot-114 (#126, Base HOSP; copy mẫu dot-56/dot-111).
 *
 * Nguồn field: `/tmp/dot56-probe-results.json` (probe sống 2026-12-12,
 * `POST api/sysuser/GetSysUserPage` bằng token user thật 000000, 7 user
 * không org / 6 với OrganizeId demo). 14 field thật (JSON camelCase):
 * gh, name, departmentCode, departmentName, organizeId, organizeName
 * (null mọi dòng), id, topOrganizeId, account, languageType (null),
 * userPassword (null — vendor set null trong code), userSecretkey (null),
 * locked (boolean, null ở 1 dòng), zt.
 *
 * Nguồn shape request (ĐỌC code vendor, không đoán):
 * - Controller: `HIS.BaseAPI/Controllers/SysUserController.cs:27-32`
 *   `GetPagintionUserListAsync(Request<OLPagination<QueryParamsBase>>)`,
 *   org = `request.OrganizeId ?? request.Data?.queryParams?.orgId`.
 * - Service: `Base.DomainService/SysUser/SysUserDmnService.cs:24-71`
 *   `GetPagintionUserList`: keyword = `queryParams.keyword` khớp
 *   `Account.Contains(keyword) || staff Name.Contains(keyword)`;
 *   sort/order ĐƯỢC NHẬN (`orderby = request.sort`, `order != "asc"` → Desc,
 *   probe verify sort=Account asc/desc thật); KHÔNG có tham số lọc khoa —
 *   `departmentCode` BFF tự lọc sau khi lấy dữ liệu (xem fetchSysUserPage).
 * - Vendor KHÔNG kiểm tra role ở endpoint này — chỉ token user thật mới
 *   được gọi; xem `isAdminOperator` + ghi chú ở route về giới hạn admin.
 *
 * CÂY USER ĐÃ DỪNG: `GetOrgUserTreeWithDept` probe FAIL (busCode 10000
 * nhưng `data=null` mọi biến thể) → KHÔNG có route cây/picker, không bịa
 * node cây. Xem `/tmp/dot56-probe-summary.md` §2.
 */

// dot-2225 (verify217 partial-fix177, đóng residual field-level
// optStr/looseStr của cụm users; tiền lệ dot-2221 notice, dot-2223
// ward-bed): đối chiếu spec .NET trực tiếp —
// GetSysUserPage (SysUserController.cs:28-31) ->
// SysUserDmnService.GetPagintionUserList (cs:24,56-73) projection
// SysUserVO: Account/Id/TopOrganizeId/zt/LanguageType/Locked lấy từ
// bảng chính a=SysUserVEntity (V_C_Sys_User), gh/Name/
// DepartmentCode/OrganizeId từ c=SysStaffEntity, DepartmentName từ
// d=SysDepartmentEntity, OrganizeName gán orgName (cs:74-77).
// SysUserVEntity: [Required] string Id (cs:19-20)/TopOrganizeId
// (25-26)/Account (31-32)/zt (61-62) -> reqStr; LanguageType là
// string? nullable (37-38, probe null) dù có [Required], Locked
// bool? nullable (55-56, probe null 1 dòng). b/c/d đều LEFT JOIN
// (cs:57) và nhánh orgId trống (29-33) không lọc c nên
// gh/Name/OrganizeId ([Required] ở SysStaffEntity cs:30-32,48-59)
// vẫn null hợp lệ khi user chưa gắn staff; DepartmentCode
// Nullable:True (SysStaffEntity cs:69-75), DepartmentName qua
// LEFT JOIN d, OrganizeName = orgList.FirstOrDefault(...)?.Name
// (cs:26,32,38, probe null) -> các field đó chuỗi-nullable strict
// kiểu. Trước đây mọi field qua optStr/looseStr: thiếu/null/trắng/
// sai kiểu ở field [Required] bị nuốt thành null, số ở field string
// bị ép thành chuỗi giả, zt bool/số được giữ — BFF trả 200 dòng
// thiếu định danh/trạng thái giả. Nay sai kiểu/thiếu field bắt
// buộc fail-closed ở schema (toPublicUser ném -> fetchSysUserPage
// ném -> route nguoi-dung/[account] usersError 502 tường minh);
// null/thiếu/trắng ở field nullable, locked null, rỗng thật
// 0/[] và trang vượt cuối (dot-2192) giữ nguyên.
const reqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'chuỗi bắt buộc không được trắng');
// Chuỗi nullable đúng kiểu .NET string: null/thiếu/trắng giữ
// nguyên, sai kiểu (số/bool/object/mảng) fail-closed thay vì ép
// chuỗi giả hoặc nuốt thành null.
const nullableStr = z.string().nullable().optional();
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
/**
 * Schema theo đúng 14 field thật (field-level dot-2225 ở trên) —
 * nhưng CHỈ 12 field trả client.
 * `userPassword`/`userSecretkey` KHÔNG có trong schema và bị loại bỏ dứt
 * khoát ở `toPublicUser` (kể cả khi vendor một ngày nào đó trả non-null).
 * `organizeName` giữ lại (null trên demo — BFF hiển thị tên org phải tự
 * tra cứu, không trông chờ field này).
 */
export const SysUserRowSchema = z
  .object({
    gh: nullableStr,
    name: nullableStr,
    departmentCode: nullableStr,
    departmentName: nullableStr,
    organizeId: nullableStr,
    organizeName: nullableStr,
    id: reqStr,
    topOrganizeId: reqStr,
    account: reqStr,
    languageType: nullableStr,
    locked: optBool,
    zt: reqStr,
  })
  .passthrough();
export type SysUserRow = z.infer<typeof SysUserRowSchema>;

/** Loại bỏ mọi field nhạy cảm trước khi trả client (phòng vendor đổi code). */
export function toPublicUser(raw: unknown): SysUserRow {
  const parsed = SysUserRowSchema.parse(raw) as Record<string, unknown>;
  delete parsed['userPassword'];
  delete parsed['userSecretkey'];
  return parsed as SysUserRow;
}

/** Sort client → tên property SysUserVO vendor dùng trong ORDER BY. */
export const USER_SORT_FIELDS = {
  account: 'Account',
  name: 'Name',
  gh: 'gh',
  departmentCode: 'DepartmentCode',
  departmentName: 'DepartmentName',
  locked: 'Locked',
  zt: 'zt',
} as const;
export type UserSortKey = keyof typeof USER_SORT_FIELDS;

/** Chỉ `Account` đã verify sống (probe asc/desc); các key còn lại là tên
 * property trong projection SysUserVO của vendor (đọc code, chưa probe live). */
export function resolveVendorSort(sort: string | null | undefined): string {
  const key = sort ?? 'account';
  // Object.hasOwn: key prototype (constructor/toString/__proto__/...) không
  // phải sort hợp lệ — tra thẳng USER_SORT_FIELDS[key] sẽ trả hàm kế thừa
  // từ Object.prototype thay vì fallback (dot-539, carry dot-519).
  return Object.hasOwn(USER_SORT_FIELDS, key)
    ? USER_SORT_FIELDS[key as UserSortKey]
    : USER_SORT_FIELDS.account;
}

export interface SysUserPageOptions {
  offset: number;
  limit: number;
  sort?: string;
  order?: 'asc' | 'desc';
  keyword?: string;
  /** Lọc khoa — vendor không nhận param này, BFF tự lọc (xem dưới). */
  departmentCode?: string;
}

/** Lấy tối đa khi phải lọc khoa ở BFF (demo 7 user; xem giới hạn trong báo cáo). */
export const DEPT_FILTER_FETCH_LIMIT = 1000;

/**
 * Body gửi BaseAPI — đúng shape probe đã verify:
 * `{AppId:"His.NextJS", OrganizeId:<org session>, Timestamp ISO8601,
 *   Data:{offset, limit, sort, order, queryParams:{keyword?}}}`.
 * KHÔNG kèm `search` (probe không gửi; service cũng không đọc nó) và
 * KHÔNG để client tự truyền OrganizeId — chỉ lấy từ session server-side.
 */
export function buildSysUserPageBody(
  organizeId: string,
  opts: SysUserPageOptions,
): Record<string, unknown> {
  const queryParams: Record<string, unknown> = {};
  if (opts.keyword) queryParams['keyword'] = opts.keyword;
  return {
    AppId: BFF_APP_ID,
    OrganizeId: organizeId,
    Timestamp: formatDotNetTimestamp(),
    Data: {
      offset: opts.offset,
      limit: opts.limit,
      sort: resolveVendorSort(opts.sort),
      order: opts.order ?? 'asc',
      queryParams,
    },
  };
}

/** OrganizeId gửi upstream = org của user trong session (topOrganizeId).
 * Session login chỉ lưu topOrganizeId; dot-55 đã verify topOrganizeId của
 * user demo = org demo 6d5752a7-234a-403e-aa1c-df8b45d3469f. */
export function resolveUserOrganizeId(operator: OperatorModel): string {
  return operator.topOrganizeId ?? operator.organizeId ?? '';
}

/**
 * Kiểm tra admin từ session — HIỆN KHÔNG XÁC ĐỊNH ĐƯỢC.
 * Session BFF chỉ chứa danh tính CheckPwd (userId/userCode/userName/
 * topOrganizeId); `isAdministrator`/`isRoot`/`isHospAdministrator`/
 * `roleIdList` không bao giờ được set vì `BuildLoginStatusOpr` (lấy
 * OperatorModel đầy đủ) CẦN JWT nên BLOCKED ở Phase 0 (xem
 * `src/app/api/auth/login/route.ts`). Vì vậy route KHÔNG 403 dựa trên
 * cờ này (sẽ chặn cả admin thật); giới hạn còn lại: bất kỳ user nào đã
 * login cũng gọi được route, nhưng org luôn bị khóa theo session và
 * token là JWT theo chính user đó — KHÔNG hardcode account admin
 * (vd 000000) để "đoán" quyền. Khi BuildLoginStatusOpr mở khóa, bật
 * kiểm tra admin ở route bằng hàm này.
 */
export function isAdminOperator(operator: OperatorModel): boolean {
  return (
    operator.isAdministrator === true ||
    operator.isRoot === true ||
    operator.isHospAdministrator === true
  );
}

/** Lọc khoa ở BFF: khớp chính xác departmentCode, không phân biệt hoa/thường.
 * Dòng không có departmentCode bị loại khi có bộ lọc (không đủ thông tin). */
export function filterByDepartmentCode<T extends { departmentCode?: string | null }>(
  rows: T[],
  departmentCode: string,
): T[] {
  const want = departmentCode.trim().toLowerCase();
  if (!want) return rows;
  return rows.filter(
    (r) => typeof r.departmentCode === 'string' && r.departmentCode.trim().toLowerCase() === want,
  );
}

export interface SysUserPageResult {
  rows: SysUserRow[];
  /** Total sau lọc (bằng total vendor khi không lọc khoa). */
  total: number;
  departmentFiltered: boolean;
}

// dot-2192 (verify185 partial-fix145, mẫu dot-2188 sysUserPageSchema
// cùng endpoint ở baseapi.ts + dot-2190 PageDataSchema): spec .NET
// trực tiếp — SysUserController.GetPagintionUserListAsync trả
// BusResult<PageResponseRow<List<SysUserVO>>> SUCCESS vô điều kiện,
// service GetPagintionUserList -> BaseDmnService.
// GetJoinOrderbyPageList luôn gán rows=ToPageListAsync(
// PageIndexOffset(offset,limit), limit, totalNumber), total=
// totalNumber (int C#, PageResponse.cs). PageIndexOffset:
// offset>0&&limit>0 -> offset/limit+1 (chia nguyên), ngược lại 1;
// nên slice thật bỏ qua (pageIndex-1)*limit dòng, KHÔNG phải offset
// khi offset không tròn limit. rows null/thiếu, dòng null/vô hướng/
// mảng lồng, total không safe-int hay rows.length lệch slice đều là
// upstream hỏng -> fail-closed (route catch -> usersError 502) thay
// vì `?? []` biến thành rỗng giả kèm total thật. Rỗng thật 0/[] và
// trang vượt cuối []/total>0 giữ nguyên. Field-level đã siết ở
// dot-2225 (reqStr/nullableStr, locked optBool dot-2076 giữ).
const SysUserRawRowSchema = z.unknown().refine(
  (v): v is Record<string, unknown> =>
    typeof v === 'object' && v !== null && !Array.isArray(v),
  'dòng người dùng không phải object',
);

export function SysUserPageDataSchema(offset: number, limit: number) {
  return z
    .object({
      total: z.number().int().nonnegative().refine(Number.isSafeInteger), // dot-2080: total Infinity/âm/lẻ fail-closed, không thành tổng giả/JSON null
      rows: z.array(SysUserRawRowSchema),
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

/**
 * Gọi `api/sysuser/GetSysUserPage` bằng JWT theo user thật.
 * - Không lọc khoa: phân trang/sort/keyword để vendor làm (đã probe thật).
 * - Có lọc khoa: vendor không nhận param khoa → lấy đủ 1 trang lớn
 *   (limit 1000), lọc `departmentCode` ở BFF rồi phân trang lại. Demo
 *   chỉ 7 user nên chấp nhận được; org lớn cần endpoint vendor hỗ trợ
 *   lọc khoa (giới hạn đã ghi trong báo cáo dot-56).
 * KHÔNG bao giờ trả token ra ngoài, KHÔNG log token (ApiClient đã redact).
 */
export async function fetchSysUserPage(
  operator: OperatorModel,
  opts: SysUserPageOptions,
): Promise<SysUserPageResult> {
  const organizeId = resolveUserOrganizeId(operator);
  if (!organizeId) {
    throw new ApiError('Phiên đăng nhập thiếu thông tin cơ sở', { code: 'NO_ORGANIZE', status: 401 });
  }
  const token = await getUserToken(operator);
  const headers = { Authorization: `Bearer ${token}` };
  const dept = opts.departmentCode?.trim();
  if (dept) {
    const page = await baseApi().post(
      '/api/sysuser/GetSysUserPage',
      buildSysUserPageBody(organizeId, {
        offset: 0,
        limit: DEPT_FILTER_FETCH_LIMIT,
        sort: opts.sort,
        order: opts.order,
        keyword: opts.keyword,
      }),
      SysUserPageDataSchema(0, DEPT_FILTER_FETCH_LIMIT),
      { headers },
    );
    const filtered = filterByDepartmentCode(page.rows.map(toPublicUser), dept);
    return {
      rows: filtered.slice(opts.offset, opts.offset + opts.limit),
      total: filtered.length,
      departmentFiltered: true,
    };
  }
  const page = await baseApi().post(
    '/api/sysuser/GetSysUserPage',
    buildSysUserPageBody(organizeId, opts),
    SysUserPageDataSchema(opts.offset, opts.limit),
    { headers },
  );
  return {
    rows: page.rows.map(toPublicUser),
    total: page.total,
    departmentFiltered: false,
  };
}

/* ---- Response chuẩn (hợp đồng với builder B — không đổi shape) ---- */

/** Lấy operator từ session BFF; null khi chưa login/hết hạn. */
export function getUsersOperator(req: NextRequest): OperatorModel | null {
  return getSession(req.cookies.get(SESSION_COOKIE)?.value);
}

/** Response 401 chuẩn khi chưa login. */
export function usersUnauthorized(): NextResponse {
  return NextResponse.json(
    { ok: false, error: 'Phiên đăng nhập không hợp lệ', kind: 'AUTH' },
    { status: 401 },
  );
}

export function usersOk(
  data: SysUserRow[],
  total: number,
  extra?: Record<string, unknown>,
): NextResponse {
  return NextResponse.json({
    ok: true,
    data,
    total,
    source: { endpoint: 'api/sysuser/GetSysUserPage' },
    orgFiltered: true,
    ...extra,
  });
}

/** Map lỗi upstream/auth thành `{ok:false, error, kind, detail?}`. */
export function usersError(e: unknown, label: string): NextResponse {
  if (e instanceof ApiError && (e.status === 401 || e.code === 40000 || e.code === 40001 || e.code === 'NO_ORGANIZE')) {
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
