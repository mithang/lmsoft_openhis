import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiError } from '@his-next/api-client';
import { formatDotNetTimestamp } from '@his-next/shared-types';
import type { OperatorModel } from '@his-next/shared-types';
import { baseApi } from './baseapi';
import { getSession, SESSION_COOKIE } from './session';
import { BFF_APP_ID, getUserToken } from './user-token';
import { stripCisSensitive } from './cis-sensitive';
import { normalizeOptBool } from './text-normalize';
import { sysUserUpstreamRows } from './users-page';

/**
 * Bảng người dùng chỉ-đọc — dot-114 (#126, CIS; copy mẫu dot-56/dot-111).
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

// dot-1652: account/gh/departmentCode số, locked 1/0, total chuỗi
// số từng vỡ parse cả trang người dùng vì 1 dòng/1 field.
const optStr = z
  .unknown()
  .optional()
  .transform((v) =>
    // dot-1756: mã/tên object/mảng từng ném vỡ cả danh sách vì 1
    // dòng (union chỉ string/number/boolean); sai kiểu thành thiếu
    // như boolean dot-1662, không hiện '[object Object]'.
    typeof v === 'string' ||
          (typeof v === 'number' && Number.isFinite(v))
        ? String(v)
        : null,
  );
const optBool = z
  .unknown()
  .optional()
  .transform((v) => normalizeOptBool(v));
// dot-1767: zt/px/kflb... object/mảng từng ném vỡ cả danh sách vì
// 1 dòng (union chỉ string/number/boolean, sót sau optStr dot-1756);
// giữ nguyên vô hướng string/số hữu hạn/boolean/null như cũ (test cũ
// khóa zt số giữ số), sai kiểu thành null như thiếu.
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
 * `userPassword`/`userSecretkey` KHÔNG có trong schema và bị loại bỏ dứt
 * khoát ở `toPublicUser` (kể cả khi vendor một ngày nào đó trả non-null).
 * `organizeName` giữ lại (null trên demo — BFF hiển thị tên org phải tự
 * tra cứu, không trông chờ field này).
 */
export const SysUserRowSchema = z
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
export type SysUserRow = z.infer<typeof SysUserRowSchema>;

/** Loại bỏ mọi field nhạy cảm trước khi trả client (phòng vendor đổi code).
 * dot-1376: strip denylist case-insensitive (UserPassword/PASSWORD/token...
 * passthrough) thay xóa đúng-case; giữ organizeId/topOrganizeId — cột tường
 * minh ở nguoi-dung/UserDetail. */
export function toPublicUser(raw: unknown): SysUserRow {
  const parsed = SysUserRowSchema.parse(raw) as Record<string, unknown>;
  return stripCisSensitive(parsed, new Set(['organizeid', 'toporganizeid'])) as SysUserRow;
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
  // `__proto__`…) không phải sort hợp lệ — fallback `Account` (dot-519/528).
  // dot-1607: sort đệm ' name ' trim trước tra (trước rơi fallback Account).
  const key = (sort ?? '').trim();
  if (key && Object.hasOwn(USER_SORT_FIELDS, key)) {
    return USER_SORT_FIELDS[key as UserSortKey];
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
  // dot-1607: keyword đệm trim/trắng bỏ, OrganizeId đệm trim, order
  // đệm/hoa thường chuẩn hoá (vendor: order != "asc" -> Desc nên
  // ' asc ' từng thành Desc), offset/limit nguyên không âm/hữu hạn.
  const keyword = (opts.keyword ?? '').trim();
  if (keyword) queryParams['keyword'] = keyword;
  const offset = Number.isFinite(opts.offset) ? Math.max(0, Math.trunc(opts.offset)) : 0;
  const limit = Number.isFinite(opts.limit) ? Math.max(1, Math.trunc(opts.limit)) : 1;
  return {
    AppId: BFF_APP_ID,
    OrganizeId: organizeId.trim(),
    Timestamp: formatDotNetTimestamp(),
    Data: {
      offset,
      limit,
      sort: resolveVendorSort(opts.sort),
      order: (opts.order ?? 'asc').trim().toLowerCase() === 'desc' ? 'desc' : 'asc',
      queryParams,
    },
  };
}

/** OrganizeId gửi upstream = org của user trong session (topOrganizeId).
 * Session login chỉ lưu topOrganizeId; dot-55 đã verify topOrganizeId của
 * user demo = org demo 6d5752a7-234a-403e-aa1c-df8b45d3469f. */
export function resolveUserOrganizeId(operator: OperatorModel): string {
  // dot-1563: top trống/chỉ-khoảng-trắng lùi sang organizeId (như
  // session-org norm) thay vì chặn ở '   ' rồi báo thiếu cơ sở; mã
  // trả về đã trim để body upstream không mang đệm khoảng trắng.
  // dot-1662: mã tổ chức số từ phiên lệch kiểu từng vỡ .trim().
  const text = (v: unknown): string =>
    typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
      ? String(v).trim()
      : '';
  return text(operator.topOrganizeId) || text(operator.organizeId);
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
  // dot-1563: trim cả mã phía dòng — route đã zod-trim tham số lọc nên
  // dòng departmentCode đệm ' KS01 ' từng bị loại khỏi chính khoa của
  // nó (option dropdown sinh từ dòng đó chọn vào ra 0 dòng).
  return rows.filter(
    (r) =>
      typeof r.departmentCode === 'string' && r.departmentCode.trim().toLowerCase() === want,
  );
}

export interface SysUserPageResult {
  rows: SysUserRow[];
  /** Total sau lọc (bằng total vendor khi không lọc khoa). */
  total: number;
  departmentFiltered: boolean;
}

const SysUserPageDataSchema = z.object({
  // dot-2197: total vendor là `int` (PageResponse.total) và rows
  // List<SysUserVO> — total chuỗi/thập phân/âm/thiếu, rows thiếu
  // hẳn từng qua safeCount/?? [] thành tổng/rỗng giả. Nay schema
  // chặt + sysUserUpstreamRows kiểm invariant cửa sổ trang
  // (lib/users-page.ts), lệch spec ném lỗi tường minh. rows=null
  // chỉ còn hợp lệ khi total=0.
  total: z
    .number()
    .refine((v) => Number.isSafeInteger(v) && v >= 0),
  rows: z.array(z.unknown()).nullable(),
});

/** Dòng vendor đã kiểm invariant hoặc ném lỗi upstream tường minh. */
function checkedUpstreamRows(
  page: z.infer<typeof SysUserPageDataSchema>,
  offset: number,
  limit: number,
): Record<string, unknown>[] {
  const rows = sysUserUpstreamRows(page, offset, limit);
  if (rows === null) {
    throw new ApiError('Dữ liệu người dùng từ máy chủ không đúng định dạng', {
      code: 'UPSTREAM_SHAPE',
      status: 502,
    });
  }
  return rows;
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
      SysUserPageDataSchema, // dot-2085: ApiClient.post output-type (dot-2081), bỏ cast ZodType
      { headers },
    );
    // dot-2197: dòng null/vô hướng/mảng lồng hoặc rows ngắn hơn
    // cửa sổ vendor không còn lọc lặng (khoa mất im lặng) —
    // fail-closed như nhánh không lọc khoa.
    const upstreamRows = checkedUpstreamRows(page, 0, DEPT_FILTER_FETCH_LIMIT);
    const filtered = filterByDepartmentCode(upstreamRows.map(toPublicUser), dept);
    // dot-1607: slice cùng offset/limit đã chuẩn hoá như body upstream.
    const offset = Number.isFinite(opts.offset) ? Math.max(0, Math.trunc(opts.offset)) : 0;
    const limit = Number.isFinite(opts.limit) ? Math.max(1, Math.trunc(opts.limit)) : 1;
    return {
      rows: filtered.slice(offset, offset + limit),
      total: filtered.length,
      departmentFiltered: true,
    };
  }
  const page = await baseApi().post(
    '/api/sysuser/GetSysUserPage',
    buildSysUserPageBody(organizeId, opts),
    SysUserPageDataSchema, // dot-2085: ApiClient.post output-type (dot-2081), bỏ cast ZodType
    { headers },
  );
  // dot-2197: cửa sổ kiểm theo offset/limit đã chuẩn hoá như body
  // upstream (buildSysUserPageBody); total giữ nguyên vendor,
  // không safeCount lùi/nâng nữa.
  const offset = Number.isFinite(opts.offset) ? Math.max(0, Math.trunc(opts.offset)) : 0;
  const limit = Number.isFinite(opts.limit) ? Math.max(1, Math.trunc(opts.limit)) : 1;
  const rows = checkedUpstreamRows(page, offset, limit).map(toPublicUser);
  return {
    rows,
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
