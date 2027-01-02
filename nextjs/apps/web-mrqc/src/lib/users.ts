import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiError } from '@his-next/api-client';
import { formatDotNetTimestamp } from '@his-next/shared-types';
import type { OperatorModel } from '@his-next/shared-types';
import { baseApi } from './baseapi';
import { getSession, SESSION_COOKIE, withNoStore, withSessionRefresh } from './session';
import { BFF_APP_ID, callWithUserToken, normalizedUserOrganizeId } from './user-token';
import { rejectSecretFields } from './secret-guard';

/**
 * Bảng người dùng chỉ-đọc — dot-111 (#120, MRQC; copy mẫu dot-56 #61 Base Web).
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
 * CÂY USER: `GetOrgUserTreeWithDept` probe FAIL (busCode 10000 nhưng
 * `data=null` mọi biến thể, dot-56) nên vòng 18 dựng cây chọn người
 * dùng qua endpoint sẵn có ssoadmin/GetSysUserSelectorTree — xem
 * lib/user-selector.ts và trang /nguoi-dung/chon.
 */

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

/**
 * Schema LỎNG theo đúng 14 field thật — nhưng CHỈ 12 field trả client.
 * `userPassword`/`userSecretkey` KHÔNG có trong schema; vendor trả
 * null thật nên mrqc r5 s4 chặn non-null fail-closed (secret-guard)
 * thay vì xóa thầm ở `toPublicUser`, null vẫn bị loại khỏi output.
 * `organizeName` giữ lại (null trên demo — BFF hiển thị tên org phải tự
 * tra cứu, không trông chờ field này).
 */
const SysUserRowObjectSchema = z
  .object({
    gh: optStr,
    name: optStr,
    departmentCode: optStr,
    departmentName: optStr,
    organizeId: optStr,
    organizeName: optStr,
    id: optStr,
    topOrganizeId: optStr,
    account: optStr,
    languageType: optStr,
    locked: optBool,
    zt: looseStr,
  })
  .passthrough();
export const SysUserRowSchema = rejectSecretFields(SysUserRowObjectSchema);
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
  // Object.hasOwn: key kế thừa từ prototype (`constructor`, `toString`,
  // `__proto__`…) không phải sort hợp lệ — fallback `Account` (dot-519/529).
  if (sort && Object.hasOwn(USER_SORT_FIELDS, sort)) {
    return USER_SORT_FIELDS[sort as UserSortKey];
  }
  return USER_SORT_FIELDS.account;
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
 * dot-2259: offset/limit dùng chung cho body gửi đi và schema kiểm
 * trang trả về để hai phía không lệch nhau khi opts hỏng (mẫu
 * web-sett dot-2252/web-or dot-2253/web-base-web dot-2254/web-cis
 * dot-2255/web-emr dot-2256/web-herp dot-2257/web-mrms dot-2258).
 * Khác mẫu ở semantics gốc của web-mrqc: trước đây KHÔNG chuẩn hoá
 * trong buildSysUserPageBody — route /api/nguoi-dung đã khóa
 * offset decimalIntParam(0) mặc định '0' (0..INT32_MAX, dot-1676/
 * 1804/1993), limit decimalIntParam(1,100) mặc định '20', kèm
 * refine offset thẳng hàng limit khi không lọc khoa (dot-1817);
 * chi tiết [account] quét limit 100 offset=scanned; lọc khoa nội
 * bộ 1000; vòng 5 S1 usersOk/usersError nhận req tùy chọn để gắn
 * withSessionRefresh (route truyền req mới có hiệu lực) — nên
 * caller thật không đổi hành vi. Chỉ opts hỏng khi gọi thẳng mới
 * đổi: theo Sett/OR/BaseWeb/EMR/Herp/MRMS (chỉ nguyên thật, thập
 * phân không trunc như CIS dot-1607) offset hỏng/ngoài safe-int
 * -> 0, limit hỏng -> 20 (= mặc định route MRQC, không phải 1 như
 * CIS), trần limit 1000 = DEPT_FILTER_FETCH_LIMIT nội bộ. Nhánh
 * lọc khoa giữ offset không thẳng hàng (BFF slice exact, dot-1817).
 */
function pageParamsOf(opts: SysUserPageOptions): { offset: number; limit: number } {
  const rawOffset = opts?.offset;
  const rawLimit = opts?.limit;
  return {
    offset:
      Number.isSafeInteger(rawOffset) && (rawOffset as number) >= 0 ? (rawOffset as number) : 0,
    limit:
      Number.isInteger(rawLimit) && (rawLimit as number) >= 1
        ? Math.min(DEPT_FILTER_FETCH_LIMIT, rawLimit as number)
        : 20,
  };
}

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
  const { offset, limit } = pageParamsOf(opts);
  return {
    AppId: BFF_APP_ID,
    OrganizeId: organizeId,
    Timestamp: formatDotNetTimestamp(),
    Data: {
      offset,
      limit,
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
  // Vòng 12 S1: cùng mã đã chuẩn hóa với JWT user (trắng/vô
  // hình lùi cấp dưới, trim mã thật), không mã thô lệch JWT.
  return normalizedUserOrganizeId(operator);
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
  // dot-1876: trim cả mã khoa của dòng — option lọc khoa suy từ
  // chính các dòng (UsersClient lấy departmentCode nguyên văn) nhưng
  // BFF zod .trim() giá trị gửi lên, nên dòng mã đệm 'KS01   ' trước
  // đây chọn đúng option của nó vẫn lọc ra 0 dòng (lớp dot-1871).
  return rows.filter(
    (r) => typeof r.departmentCode === 'string' && r.departmentCode.trim().toLowerCase() === want,
  );
}

/**
 * Khớp chi tiết 1 user theo account (BFF [account]): account của dòng
 * là optStr nguyên văn (cột char đệm '000000   ') trong khi BFF trim
 * segment trước khi tra — trước đây so `r.account.toLowerCase() ===
 * account.toLowerCase()` không trim phía dòng nên chính dòng vừa bấm
 * từ danh sách vẫn 404 giả. Nay trim cả hai phía, giữ không phân
 * biệt hoa/thường như cũ (hành vi BFF đã có, không phải gộp mới),
 * account trắng/vắng không khớp dòng nào, trùng mã sau trim lấy dòng
 * đầu (danh sách vẫn hiện cả hai, không giấu).
 */
export function findUserByAccount<T extends { account?: string | null }>(
  rows: readonly T[],
  account: string,
): T | undefined {
  const want = account.trim().toLowerCase();
  if (!want) return undefined;
  return rows.find(
    (r) => typeof r.account === 'string' && r.account.trim().toLowerCase() === want,
  );
}

export interface SysUserPageResult {
  rows: SysUserRow[];
  /** Total sau lọc (bằng total vendor khi không lọc khoa). */
  total: number;
  departmentFiltered: boolean;
}

// dot-2259 (verify251 partial-fix211, đóng residual rows
// z.array(z.unknown()) trong users.ts; mẫu web-sett dot-2252/
// web-or dot-2253/web-base-web dot-2254/web-cis dot-2255/web-emr
// dot-2256/web-herp dot-2257/web-mrms dot-2258): đối chiếu spec
// .NET trực tiếp — SysUserController.GetPagintionUserListAsync
// (Newtouch.HIS.SSO/HIS.BaseAPI/Controllers/SysUserController.cs:
// 28-31) trả SUCCESS vô điều kiện
// BusResult<PageResponseRow<List<SysUserVO>>>; service
// SysUserDmnService.GetPagintionUserList (Newtouch.HIS.Center/
// NewtouchHIS.Base.DomainService/SysUser/SysUserDmnService.cs:24,
// 56-78) dựng từng phần tử `new SysUserVO` qua
// GetJoinOrderbyPageList (BaseDmnService.cs:276-286:
// rows=ToPageListAsync(PageIndexOffset(offset,limit),limit,
// totalNumber), total=totalNumber; PageIndexOffset cs:367-374:
// offset>0&&limit>0 -> offset/limit+1 chia nguyên, còn lại 1) nên
// phần tử luôn object VO, rows luôn mảng (rỗng thật []+total 0,
// trang vượt cuối []+total>0), không bao giờ null/thiếu/vô
// hướng/mảng lồng. Danh tính Account/Id/TopOrganizeId lấy từ bảng
// chính a=SysUserVEntity (cs:60-62), [Required] string
// (Newtouch.HIS.Center/NewtouchHIS.Base.Domain/Entity/SysUser/
// SysUserVEntity.cs:19-20,25-26,31-32; probe dot-56/111 mọi dòng
// có đủ) -> chuỗi không trắng bắt buộc. KHÔNG siết thêm field
// ngoài danh tính: zt [Required] (cs:61-62) live có thể null,
// LanguageType string? nullable (cs:37-38, probe null), Locked
// bool? (cs:55-56, probe null 1 dòng); gh/Name/DepartmentCode/
// OrganizeId từ c và DepartmentName từ d qua LEFT JOIN (cs:57)
// nên null hợp lệ (org guard cs:39 chỉ bắt c.Id không trắng khi
// có org, field c/d còn lại vẫn nullable), OrganizeName gán
// orgName có thể null (cs:74-77, probe null) — các field đó giữ
// guard optStr/looseStr/optBool (dot-2075/2076) nguyên trạng.
// Trước đây rows unknown nullable/optional + `?? []`: dòng {}
// /thiếu danh tính/sai kiểu danh tính thành dòng người dùng giả
// 200 qua toPublicUser, rows null/thiếu thành rỗng giả kể cả khi
// total>0. Nay fail-closed: ApiClient ném BAD_SCHEMA -> route
// /api/nguoi-dung(+/[account]) usersError 502 tường minh.
// rows.length lệch slice theo PageIndexOffset cũng là upstream
// hỏng (total/rows lệch nhau) -> fail.
const identityStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'field danh tính người dùng không được trắng');
const SysUserPageRowSchema = rejectSecretFields(
  SysUserRowObjectSchema.extend({
    id: identityStr,
    topOrganizeId: identityStr,
    account: identityStr,
  }),
);

export function SysUserPageDataSchema(offset: number, limit: number) {
  // mrqc r5 s4: guard input để field bí mật lạ cấp trên cùng/dòng
  // fail tường minh thay vì bị strip thầm; output giữ nguyên.
  return rejectSecretFields(
    z.object({
      // dot-2081: total Infinity/âm/lẻ fail-closed, không thành
      // tổng giả/JSON null; dot-2259: thêm safe-int (total C# int).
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
          message: `rows.length ${data.rows.length} lệch total ${data.total} ở offset ${offset}/limit ${limit}`,
        });
      }
    }),
  );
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
  // Vòng 54 S1: JWT user qua callWithUserToken (wrapper vòng 53)
  // — token chết phía máy chủ (401/INVALIDTOKEN/TOKEN_IS_EXPIRED)
  // thì hủy đúng token hỏng, xin lại và thử lại đúng 1 lần toàn
  // bộ lần gọi (cả nhánh lọc khoa); lỗi khác không thử lại.
  return callWithUserToken(operator, async (token) => {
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
    // dot-2259: schema đã kiểm danh tính + slice trần 1000;
    // dòng rác không còn lọc lặng (khoa mất im lặng).
    const filtered = filterByDepartmentCode(page.rows.map(toPublicUser), dept);
    const { offset, limit } = pageParamsOf(opts);
    return {
      rows: filtered.slice(offset, offset + limit),
      total: filtered.length,
      departmentFiltered: true,
    };
  }
  // dot-2259: cửa sổ schema theo cùng offset/limit đã chuẩn hoá
  // như body upstream (pageParamsOf); total giữ nguyên vendor.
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
  });
}

/* ---- Response chuẩn (hợp đồng với builder B — không đổi shape) ---- */

/** Lấy operator từ session BFF; null khi chưa login/hết hạn. */
export function getUsersOperator(req: NextRequest): OperatorModel | null {
  return getSession(req.cookies.get(SESSION_COOKIE)?.value);
}

/**
 * Response 401 chuẩn khi chưa login.
 * Vòng 76 S1 (residual vòng 29/74/75): cả ba helper response
 * trong file này luôn no-store tại chính tầng lib — trước đây
 * usersOk/usersError không truyền req và nhánh 401 của
 * usersError/usersUnauthorized không có Cache-Control, chỉ
 * trông vào middleware vòng 75 nên caller quên req hay route
 * đổi matcher là cache trên máy trạm dùng chung giữ được danh
 * sách người dùng/kết quả xác thực của người trước. Gia hạn
 * cookie giữ nguyên vòng 5: có req mới gắn, 401 không bao giờ.
 */
export function usersUnauthorized(): NextResponse {
  return withNoStore(
    NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập không hợp lệ', kind: 'AUTH' },
      { status: 401 },
    ),
  );
}

/**
 * Vòng 5 S1: req tùy chọn để gắn Set-Cookie gia hạn cookie phiên
 * trượt vào response sau guard (getUsersOperator đã trượt phía máy
 * chủ) — không truyền req thì không Set-Cookie (vòng 76 S1: vẫn
 * no-store vô điều kiện). Route /api/nguoi-dung(+/[account])
 * truyền req là việc của slice route; throttle/trần/secret do
 * session.ts chốt.
 */
export function usersOk(
  data: SysUserRow[],
  total: number,
  extra?: Record<string, unknown>,
  req?: NextRequest,
): NextResponse {
  const res = NextResponse.json({
    ok: true,
    data,
    total,
    source: { endpoint: 'api/sysuser/GetSysUserPage' },
    orgFiltered: true,
    ...extra,
  });
  return withNoStore(req ? withSessionRefresh(req, res) : res);
}

/** Map lỗi upstream/auth thành `{ok:false, error, kind, detail?}`. */
export function usersError(e: unknown, label: string, req?: NextRequest): NextResponse {
  if (e instanceof ApiError && (e.status === 401 || e.code === 40000 || e.code === 40001 || e.code === 'NO_ORGANIZE')) {
    // 401 không bao giờ gia hạn cookie (vòng 4/5): phiên bị coi là
    // không hợp lệ thì không phát lại Set-Cookie kéo dài nó.
    // Vòng 76 S1: vẫn no-store như mọi response xác thực.
    return withNoStore(
      NextResponse.json(
        { ok: false, error: 'Phiên đăng nhập không hợp lệ, vui lòng đăng nhập lại', kind: 'AUTH' },
        { status: 401 },
      ),
    );
  }
  const detail = friendlyErrorMessage(e, 'Lỗi máy chủ');
  const res = NextResponse.json(
    { ok: false, error: `Không tải được ${label}`, kind: 'UPSTREAM', detail },
    { status: 502 },
  );
  // Lỗi upstream sau guard: phiên BFF vẫn sống và đã trượt phía
  // máy chủ, cookie trình duyệt đồng bộ theo như usersOk.
  return withNoStore(req ? withSessionRefresh(req, res) : res);
}
