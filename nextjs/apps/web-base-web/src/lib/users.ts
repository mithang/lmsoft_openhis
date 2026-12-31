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
 * Bảng người dùng chỉ-đọc — dot-56 (#61, Base Web).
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

// Vòng 33 S3: chốt field-level họ người dùng (residual vòng 32
// S4; họ dân tộc/quốc tịch/tính chất bệnh nhân tầng mảng đã chốt
// vòng 32). Spec .NET: SysUserController.GetPagintionUserListAsync
// trả PageResponseRow<List<SysUserVO>>; SysUserDmnService.
// GetPagintionUserList dựng `new SysUserVO` với Account/Id/
// TopOrganizeId/LanguageType/Locked/zt từ a=SysUserVEntity,
// gh/Name/DepartmentCode/OrganizeId từ c (LEFT JOIN staff),
// DepartmentName từ d (LEFT JOIN khoa), OrganizeName gán orgName
// (có thể null), UserPassword/UserSecretkey gán null tường minh.
// SysUserVO: gh/Name/DepartmentCode/DepartmentName/OrganizeId/
// OrganizeName string; SysUserVEntity: Id/TopOrganizeId/Account
// [Required] string, LanguageType string?, Locked bool?,
// zt [Required] string nhưng live có thể null (dot-2254) nên giữ
// null thật. Newtonsoft serialize mọi property kể cả null nên
// thiếu field là lệch hợp đồng. Trước sửa guard lỏng dot-2075/
// 2076 biến sai kiểu thành null lặng (gh số thành chuỗi, locked
// 1/'0' thành bool, zt số/bool giữ nguyên) và mọi field optional
// nên dòng {} qua thành người dùng giả 200. Nay chuỗi nullable
// bắt buộc có mặt, danh tính chuỗi không trắng, locked chỉ
// bool/null thật; lệch spec ném BAD_SCHEMA -> route
// /api/nguoi-dung(+/[account]) usersError 502 tiếng Việt có dấu.
// Passthrough field lạ vendor thêm (vd mustChangePassword).
const identityStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'Trường danh tính người dùng không được để trắng');
const nullableStr = z.string().nullable();

/**
 * Schema strict theo đúng 14 field thật — nhưng CHỈ 12 field trả client.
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
    id: identityStr,
    topOrganizeId: identityStr,
    account: identityStr,
    languageType: nullableStr,
    locked: z.boolean().nullable(),
    zt: nullableStr,
  })
  .passthrough();
export type SysUserRow = z.infer<typeof SysUserRowSchema>;

/**
 * Vòng 52 S4: cắt field bí mật khỏi dòng người dùng trước khi trả
 * browser phải khớp chính sách Safe() phía HOSP.API
 * (BaseController.StripSecrets: mọi khóa chứa password/secretkey
 * hoặc đúng accesskey, không phân biệt hoa-thường, đệ quy mọi
 * cấp) và mở rộng cho token/khóa phiên. Trước đây toPublicUser
 * chỉ xóa đúng hai khóa camelCase cấp ngoài
 * `userPassword`/`userSecretkey`, nên biến thể vendor đổi cách
 * serialize (`UserPassword`, `USER_PASSWORD`, `user_password`),
 * khóa bí mật khác (`accessToken`, `appSecret`, `accessKey`) và
 * object lồng (`logOnEntity.UserPassword`) vẫn đi nguyên văn qua
 * `.passthrough()` ra /api/nguoi-dung. Nay so khóa sau khi bỏ
 * gạch dưới/gạch ngang/khoảng trắng + hạ chữ thường, cắt đệ quy
 * object/mảng lồng và `__proto__`; cờ `mustChangePassword` là
 * boolean trạng thái (không phải bí mật) nên giữ nguyên, field
 * lạ hợp lệ khác (mô tả, thứ tự…) vẫn passthrough như cũ.
 * Trần sâu 64: lồng sâu hơn bị thay null thay vì đệ quy tràn
 * ngăn xếp hoặc giữ nguyên phần chưa kiểm (fail-closed).
 */
const PUBLIC_USER_MAX_DEPTH = 64;
const SENSITIVE_USER_KEYS = new Set([
  'pwd',
  'secret',
  'accesskey',
  'apikey',
  'privatekey',
  'authorization',
  'cookie',
  'setcookie',
  'sessionid',
]);

function isSensitiveUserKey(key: string): boolean {
  const normalized = key.toLowerCase().replace(/[_\-\s]+/g, '');
  if (normalized === 'mustchangepassword') return false;
  return (
    normalized.includes('password') ||
    normalized.includes('secretkey') ||
    normalized.endsWith('pwd') ||
    normalized.endsWith('token') ||
    normalized.endsWith('secret') ||
    normalized.endsWith('apikey') ||
    normalized.endsWith('accesskey') ||
    normalized.endsWith('privatekey') ||
    SENSITIVE_USER_KEYS.has(normalized)
  );
}

function stripSensitiveUserValue(value: unknown, depth: number): unknown {
  if (depth > PUBLIC_USER_MAX_DEPTH) return null;
  if (Array.isArray(value)) {
    const out: unknown[] = [];
    for (let i = 0; i < value.length; i += 1) {
      out.push(
        i in value ? stripSensitiveUserValue(value[i], depth + 1) : null,
      );
    }
    return out;
  }
  if (value && typeof value === 'object') {
    const proto: unknown = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) return value;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k === '__proto__' || isSensitiveUserKey(k)) continue;
      out[k] = stripSensitiveUserValue(v, depth + 1);
    }
    return out;
  }
  return value;
}

/** Loại bỏ mọi field nhạy cảm trước khi trả client (phòng vendor đổi code). */
export function toPublicUser(raw: unknown): SysUserRow {
  const parsed = SysUserRowSchema.parse(raw) as Record<string, unknown>;
  return stripSensitiveUserValue(parsed, 0) as SysUserRow;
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
  // Object.hasOwn: key kế thừa Object.prototype (constructor/toString/__proto__…)
  // truthy nên `??` không fallback và sẽ trả hàm/object thay chuỗi sort.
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
/** dot-2254: offset/limit Infinity/lẻ/âm từng gửi pagination hỏng
 * xuống gốc (route đã chặn nhưng fetch nội bộ/lọc khoa thì không);
 * limit trần 1000 = DEPT_FILTER_FETCH_LIMIT nội bộ. Dùng chung cho
 * body gửi đi và schema kiểm trang trả về để hai phía không lệch
 * nhau khi opts hỏng (mẫu web-sett dot-2252/web-or dot-2253). */
function pageParamsOf(opts: SysUserPageOptions): { offset: number; limit: number } {
  const rawOffset = opts?.offset;
  const rawLimit = opts?.limit;
  return {
    offset: Number.isInteger(rawOffset) && (rawOffset as number) >= 0 ? (rawOffset as number) : 0,
    limit: Number.isInteger(rawLimit) && (rawLimit as number) >= 1 ? Math.min(1000, rawLimit as number) : 20,
  };
}

export function buildSysUserPageBody(
  organizeId: string,
  opts: SysUserPageOptions,
): Record<string, unknown> {
  // dot-3385 (vòng7 slice4): body dựng từ field đặt tên tường minh,
  // không spread opts — khóa lạ client chèn (identitySig/
  // identityNonce/Token/OrganizeId mọi biến thể hoa-thường, kể cả
  // trong queryParams mà service dùng làm org dự phòng
  // `Data.queryParams.orgId`) không lọt upstream. order/keyword
  // chuẩn hóa runtime: order chỉ 'asc'|'desc' (trước đây passthrough
  // nguyên giá trị cast từ JSON client), keyword chỉ chuỗi thật.
  // KHÔNG ký identitySig: BaseAPI không có IdentitySigVerifier
  // (chỉ HOSP.API 5333 verify) — ký ở đây không được kiểm, chỉ
  // phát tán nonce/sig, nguy cơ IDENTITY_SIG_INVALID nếu chuyển
  // tiếp tới HOSP.API; ký thuộc base-api.ts.
  const queryParams: Record<string, unknown> = {};
  if (typeof opts.keyword === 'string' && opts.keyword) queryParams['keyword'] = opts.keyword;
  const { offset, limit } = pageParamsOf(opts);
  return {
    AppId: BFF_APP_ID,
    OrganizeId: organizeId.trim(),
    Timestamp: formatDotNetTimestamp(),
    Data: {
      offset,
      limit,
      sort: resolveVendorSort(opts.sort),
      order: opts.order === 'desc' ? 'desc' : 'asc',
      queryParams,
    },
  };
}

/** OrganizeId gửi upstream = org của user trong session (topOrganizeId).
 * Session login chỉ lưu topOrganizeId; dot-55 đã verify topOrganizeId của
 * user demo = org demo 6d5752a7-234a-403e-aa1c-df8b45d3469f. */
export function resolveUserOrganizeId(operator: OperatorModel): string {
  // dot-3353: trắng coi như thiếu + trim — topOrganizeId ''/' ' từng
  // che organizeId thật và gửi OrganizeId trắng lên GetSysUserPage.
  return operator.topOrganizeId?.trim() || operator.organizeId?.trim() || '';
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
    (r) => typeof r.departmentCode === 'string' && r.departmentCode.trim().toLowerCase() === want, // dot-1966
  );
}

export interface SysUserPageResult {
  rows: SysUserRow[];
  /** Total sau lọc (bằng total vendor khi không lọc khoa). */
  total: number;
  departmentFiltered: boolean;
}

// dot-2254 (verify246 partial-fix206, đóng residual rows
// z.array(z.unknown()); mẫu web-sett dot-2252/web-or dot-2253):
// đối chiếu spec .NET trực tiếp — SysUserController.
// GetPagintionUserListAsync (HIS.BaseAPI/Controllers/
// SysUserController.cs:28-31) trả SUCCESS vô điều kiện
// BusResult<PageResponseRow<List<SysUserVO>>>; service
// SysUserDmnService.GetPagintionUserList (Newtouch.HIS.Center/
// .../SysUser/SysUserDmnService.cs:24,56-77) dựng từng phần tử
// `new SysUserVO` qua GetJoinOrderbyPageList (BaseDmnService.cs:
// 276-285: rows=ToPageListAsync(PageIndexOffset(offset,limit),
// limit,totalNumber), total=totalNumber; PageIndexOffset cs:
// 367-374: offset>0&&limit>0 -> offset/limit+1 chia nguyên, còn
// lại 1) nên phần tử luôn object VO, rows luôn mảng (rỗng thật
// []+total 0, trang vượt cuối []+total>0), không bao giờ
// null/thiếu/vô hướng/mảng lồng. Danh tính Account/Id/
// TopOrganizeId lấy từ bảng chính a=SysUserVEntity (cs:60-62),
// [Required] string (Entity/SysUser/SysUserVEntity.cs:19-20,
// 25-26,31-32; probe dot-56 mọi dòng có đủ) -> chuỗi không trắng
// bắt buộc. KHÔNG siết thêm [Required] chưa chứng minh: zt
// (cs:61-62) live có thể null, LanguageType string? nullable
// (cs:37-38, probe null), Locked bool? (cs:55-56, probe null 1
// dòng); gh/Name/DepartmentCode/OrganizeId từ c và
// DepartmentName từ d qua LEFT JOIN (cs:57) nên null hợp lệ khi
// user chưa gắn staff/khoa, OrganizeName gán orgName có thể null
// (cs:74-77, probe null) — các field đó giữ null thật, vòng 33
// S3 siết field-level ngay trong SysUserRowSchema. Trước đây
// rows unknown + `?? []`: dòng {}/thiếu danh tính/sai kiểu danh
// tính thành dòng người dùng giả 200, rows null/thiếu thành rỗng
// giả kèm total thật. Nay fail-closed: ApiClient ném BAD_SCHEMA
// -> route /api/nguoi-dung(+/[account]) usersError 502 tường
// minh. rows.length lệch slice theo PageIndexOffset cũng là
// upstream hỏng (total/rows lệch nhau) -> fail.
const SysUserPageRowSchema = SysUserRowSchema;

export function SysUserPageDataSchema(offset: number, limit: number) {
  return z
    .object({
      // dot-2080: total Infinity/âm/lẻ fail-closed, không thành tổng
      // giả/JSON null; dot-2254: thêm safe-int (total C# int).
      total: z.number().int().nonnegative().refine(Number.isSafeInteger),
      rows: z.array(SysUserPageRowSchema),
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
          message: `Số dòng trả về ${data.rows.length} lệch tổng số ${data.total} tại vị trí bắt đầu ${offset}, giới hạn ${limit}`,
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
    const { offset, limit } = pageParamsOf(opts);
    return {
      rows: filtered.slice(offset, offset + limit),
      total: filtered.length,
      departmentFiltered: true,
    };
  }
  const { offset, limit } = pageParamsOf(opts);
  const page = await baseApi().post(
    '/api/sysuser/GetSysUserPage',
    buildSysUserPageBody(organizeId, opts),
    SysUserPageDataSchema(offset, limit),
    { headers },
  );
  return {
    rows: page.rows.map(toPublicUser),
    total: page.total,
    departmentFiltered: false,
  };
}

/* ---- Response chuẩn (hợp đồng với builder B — không đổi shape) ---- */

// Vòng 33 S4: như catalog.ts — builder không nhận req nên no-store
// tường minh mọi nhánh; danh sách/thông tin người dùng đã xác thực
// không vào cache để phát lại sau đăng xuất/đổi tài khoản.
const NO_STORE = { 'Cache-Control': 'no-store' };

/** Lấy operator từ session BFF; null khi chưa login/hết hạn. */
export function getUsersOperator(req: NextRequest): OperatorModel | null {
  return getSession(req.cookies.get(SESSION_COOKIE)?.value);
}

/** Response 401 chuẩn khi chưa login. */
export function usersUnauthorized(): NextResponse {
  return NextResponse.json(
    { ok: false, error: 'Phiên đăng nhập không hợp lệ', kind: 'AUTH' },
    { status: 401, headers: NO_STORE },
  );
}

export function usersOk(
  data: SysUserRow[],
  total: number,
  extra?: Record<string, unknown>,
): NextResponse {
  return NextResponse.json(
    {
      ok: true,
      data,
      total,
      source: { endpoint: 'api/sysuser/GetSysUserPage' },
      orgFiltered: true,
      ...extra,
    },
    { headers: NO_STORE },
  );
}

/** Map lỗi upstream/auth thành `{ok:false, error, kind, detail?}`. */
export function usersError(e: unknown, label: string): NextResponse {
  if (e instanceof ApiError && (e.status === 401 || e.code === 40000 || e.code === 40001 || e.code === 'NO_ORGANIZE')) {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập không hợp lệ, vui lòng đăng nhập lại', kind: 'AUTH' },
      { status: 401, headers: NO_STORE },
    );
  }
  const detail = friendlyErrorMessage(e, 'Lỗi máy chủ');
  return NextResponse.json(
    { ok: false, error: `Không tải được ${label}`, kind: 'UPSTREAM', detail },
    { status: 502, headers: NO_STORE },
  );
}
