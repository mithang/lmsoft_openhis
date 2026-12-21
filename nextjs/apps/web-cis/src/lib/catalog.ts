import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiClient, ApiError } from '@his-next/api-client';
import { formatDotNetTimestamp } from '@his-next/shared-types';
import type { OperatorModel } from '@his-next/shared-types';
import { baseApi, baseApiTypedRows } from './baseapi';
import { authCenterUrl } from './env';
import { getSession, SESSION_COOKIE } from './session';
import { tokenCacheExpiresAtMs } from './user-token';
import { stripCisSensitive } from './cis-sensitive';

/**
 * Danh mục dùng chung chỉ-đọc — dot-112 (#124, CIS), mở rộng dot-55 (#60).
 *
 * Port `web-base-web/src/lib/catalog.ts` (schema + lọc org + response chuẩn),
 * nhưng gọi BaseAPI bằng **app-token** AuthCenter 8015
 * (His.NextJS → HIS.BaseAPI) thay vì JWT user thật — probe-gate dot-112:
 * 13g + probe112.py PASS 5/5 bằng app-token, số dòng khớp đúng probe
 * user-token dot-55 (GetsysDepartList 18 → lọc org → 17).
 *
 * LƯU Ý: `manage-api.ts getAppToken()` target `API.Manage` (8016), KHÔNG
 * dùng được cho BaseAPI 7001 — helper app-token ở đây xin token riêng
 * target `HIS.BaseAPI` (mẫu `ward-bed.ts` của HOSP, dot-78). Token CHỈ giữ
 * trong bộ nhớ (cache in-memory theo `exp`), KHÔNG ghi file/log/commit.
 *
 * Nguồn field: `~/workspace/goals/openhis-local-runtime-and-role-screenshots/hidden_files/dot-112-probe/112-sample-rows.json`
 * (dòng thật probe sống 2026-12-13). DepartSchema đã siết field-level
 * strict theo spec .NET + probe cột DB ở dot-2316 (xem khối đối chiếu
 * trước DepartSchema), vẫn `.passthrough()` field lạ vendor thêm.
 *
 * Envelope gửi BaseAPI: `{AppId:"His.NextJS", Timestamp ISO8601, OrganizeId?, Data?}`.
 * KHÔNG để client tự truyền OrganizeId/UserId — chỉ lấy từ session
 * server-side (`operator.topOrganizeId`, đã verify = org demo 6d5752a7-…).
 *
 * LỆCH ĐÃ BIẾT (ghi rõ ở route, không bịa dữ liệu):
 * - GetsysDepartList trả TOÀN BỘ khoa zt=1 (17 org demo + 1 org khác) vì
 *   service bỏ qua OrganizeId → BFF PHẢI lọc bằng `filterByOrg`.
 * - GetMenubyId FAIL 40004 (lệch DB UnionDb vs BaseDb) → KHÔNG build route.
 */

/** AppId BFF gọi BaseAPI — đúng body probe đã verify. */
export const CATALOG_APP_ID = 'His.NextJS';
/** Target token cho HIS.BaseAPI. */
export const CATALOG_TOKEN_TARGET = 'HIS.BaseAPI';

// dot-1607: token đệm trim, trắng bị chặn (trước qua min(1) rồi Bearer đệm/trắng).
const AppTokenSchema = z.object({ Token: z.string().trim().min(1) }).passthrough();

let _authClient: ApiClient | null = null;
function authClient(): ApiClient {
  _authClient ??= new ApiClient({ baseUrl: authCenterUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _authClient;
}

interface CachedAppToken {
  token: string;
  expiresAtMs: number;
}
let cachedAppToken: CachedAppToken | null = null;
let catalogTokenInflight: Promise<string> | null = null;

/** App-token target HIS.BaseAPI; tự xin lại khi hết hạn (theo `exp`, xin lại trước 60s).
 * dot-1619: gộp xin song song thành 1 request như user-token dot-185;
 * hạn cache qua tokenCacheExpiresAtMs (exp đã qua/cực lớn không giữ mãi). */
export async function getCatalogAppToken(): Promise<string> {
  // dot-1767: prune token hết hạn ngay khi vào như user-token
  // dot-1756 — AuthCenter lỗi kéo dài từng giữ token chết vô hạn.
  if (cachedAppToken && cachedAppToken.expiresAtMs <= Date.now()) cachedAppToken = null;
  if (cachedAppToken && cachedAppToken.expiresAtMs - Date.now() > 60_000) return cachedAppToken.token;
  if (catalogTokenInflight) return catalogTokenInflight;
  catalogTokenInflight = (async (): Promise<string> => {
    const res = await authClient().post(
      '/api/Auth/GetAppToken',
      { AppId: CATALOG_APP_ID, Data: CATALOG_TOKEN_TARGET },
      AppTokenSchema,
    );
    cachedAppToken = { token: res.Token, expiresAtMs: tokenCacheExpiresAtMs(res.Token) };
    return res.Token;
  })();
  try {
    return await catalogTokenInflight;
  } finally {
    catalogTokenInflight = null;
  }
}

/* ---- Kiểu strict field-level cho DepartSchema (dot-2316) ---- */
// dot-2316 (partial-fix268, verify308; đóng residual catalog
// DepartSchema lỏng mà dot-2306 svc để lại, cùng họ dot-2315
// web-base-web): đường catalog /api/danh-muc/khoa gọi CÙNG
// endpoint GetsysDepartList (OrgServiceController.cs:74-83,
// OrganizeId trắng -> FAIL, còn lại SUCCESS vô điều kiện,
// Data=List<SysDepartmentEntity> đầy đủ field, không
// subset/VO/LEFT JOIN) -> SysDepartmentDmnService.GetList
// (cs:22-25) -> FindAllWithAttr không lọc zt/OrganizeId.
// Entity SysDepartmentEntity.cs (Center): Id/OrganizeId/
// TopOrganizeId/Name/Code/zt/CreatorCode String non-nullable
// (cs:16,21,26,36,41,86,61), mzzybz Int32 (cs:51), yjbz
// Boolean (cs:56), CreateTime DateTime non-nullable (cs:66);
// ParentId/py/zxks/ybksbm/zlks/iscz/ybksbm2/LastModifierCode
// String (cs:31,46,91,96,111,101,106,76), LastModifyTime
// DateTime? (cs:71), px Int32? (cs:81). Probe SELECT
// read-only 2026-12-21 (NewtouchHIS_Base.dbo.Sys_Department,
// 18 dòng, 18 zt='1'): cột NOT NULL Id/OrganizeId/
// TopOrganizeId/Name/Code/zt/CreatorCode/CreateTime + mzzybz
// tinyint + yjbz bit, null/trắng 0/18 ở field chuỗi bắt buộc;
// cột YES nullable ParentId (null 18/18), py (null 0),
// LastModifyTime/LastModifierCode (null 7/18), px (null
// 18/18), zxks (null 0), ybksbm (null 1/18), iscz/ybksbm2
// (null 18/18), zlks (null 0) nên không siết req dù probe 0
// null. Trước sửa mọi field qua optStr/optNum/optBool/
// looseStr (dot-1652/1756/1767 nuốt sai kiểu thành null):
// dòng {}/all-null/thiếu/trắng/sai kiểu ở field bắt buộc vẫn
// qua thành khoa thiếu danh tính giả 200 (filterByOrg còn giữ
// dòng không org). Nay reqStr/reqInt/boolean field NOT NULL
// đã chứng minh, strictNullableStr/nullableInt field cột
// nullable (null/thiếu/trắng giữ nguyên, sai kiểu fail); lệch
// spec ném BAD_SCHEMA -> route catalogError 502 tường minh;
// [] rỗng thật giữ nguyên, zt='0' hợp lệ vì service không
// lọc zt. Cột DB ngoài entity (ksdh/ksxx/UploadYB/RevokeYB)
// không khai — passthrough giữ nguyên, residual ghi report.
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

/* ---- Envelope + lọc org ---- */

/**
 * Envelope gửi BaseAPI cho endpoint danh mục — đúng body probe đã verify:
 * `{AppId:"His.NextJS", Timestamp ISO8601, OrganizeId?, Data?}`.
 */
export function catalogEnvelope(organizeId?: string | null, data?: unknown) {
  const body: Record<string, unknown> = {
    AppId: CATALOG_APP_ID,
    Timestamp: formatDotNetTimestamp(),
  };
  // dot-1563: mã tổ chức đệm khoảng trắng không gửi nguyên văn lên
  // upstream; chỉ-khoảng-trắng = thiếu mã (bỏ field như null/rỗng).
  const org = (organizeId ?? '').trim();
  if (org) body['OrganizeId'] = org;
  if (data !== undefined) body['Data'] = data;
  return body;
}

/**
 * OrganizeId gửi upstream = org của user trong session.
 * dot-1563: giữ thứ tự organizeId trước topOrganizeId (lọc khoa theo
 * organizeId — đổi sang top sẽ giữ cả khoa tổ chức khác cùng top, xem
 * fixture dot-112), nhưng mã trống/chỉ-khoảng-trắng phải lùi sang
 * topOrganizeId như session-org (norm trim) thay vì chặn ở ''/'   '
 * rồi fetchCatalog báo thiếu cơ sở dù phiên có top thật. Mã trả về đã
 * trim để envelope/lọc cùng một dạng.
 */
export function resolveOrganizeId(
  operator: Partial<OperatorModel> & {
    OrganizeId?: unknown;
    TopOrganizeId?: unknown;
  },
): string {
  // dot-1662: mã tổ chức số từ phiên lệch kiểu từng vỡ .trim().
  // dot-1989: dạng vendor PascalCase (OrganizeId/TopOrganizeId) cùng
  // đọc như camelCase của phiên — trước đây bị bỏ qua thành ''.
  const text = (v: unknown): string =>
    typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
      ? String(v).trim()
      : '';
  return (
    text(operator.organizeId) ||
    text(operator.OrganizeId) ||
    text(operator.topOrganizeId) ||
    text(operator.TopOrganizeId)
  );
}

// dot-2085: constraint chỉ 4 cột org thật sự đọc — row schema typed
// (PatiArea) không có index signature nên caller từng phải cast
// as unknown as Record[]; Record<string, unknown> vẫn thỏa.
type OrgRow = {
  organizeId?: unknown;
  OrganizeId?: unknown;
  topOrganizeId?: unknown;
  TopOrganizeId?: unknown;
};

/**
 * Lọc danh mục theo org của user. GetsysDepartList trả toàn bộ khoa mọi org
 * (service bỏ qua OrganizeId) nên BFF phải tự lọc: giữ dòng có `organizeId`
 * hoặc `topOrganizeId` trùng org user (so sánh không phân biệt hoa/thường).
 * Dòng không có cả hai cột thì giữ lại (không đủ thông tin để loại).
 */
export function filterByOrg<T extends OrgRow>(rows: T[], organizeId: string): T[];
export function filterByOrg<T extends Record<string, unknown>>(rows: T[], organizeId: string): T[];
export function filterByOrg(rows: OrgRow[], organizeId: string): OrgRow[] {
  // dot-1563: trim hai phía như session-org — mã đệm ' ORG ' không
  // thành tổ chức lạ bị lọc mất, mã chỉ-khoảng-trắng = không có cột
  // org (giữ dòng như rỗng/null, không loại oan).
  const want = organizeId.trim().toLowerCase();
  if (!want) return rows;
  // dot-1662: organizeId/topOrganizeId dạng số từng bị coi không
  // có cột org nên dòng tổ chức khác được giữ (fail-open); mã số
  // so khớp như chuỗi, boolean/object vẫn là không có thông tin.
  const norm = (v: unknown): string | null => {
    const text =
      typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
        ? String(v).trim()
        : '';
    return text !== '' ? text.toLowerCase() : null;
  };
  return rows.filter((r) => {
    const org = norm(r['organizeId']) ?? norm(r['OrganizeId']);
    const top = norm(r['topOrganizeId']) ?? norm(r['TopOrganizeId']);
    if (!org && !top) return true;
    return org === want || top === want;
  });
}

/* ---- Gọi BaseAPI kèm app-token ---- */

export interface CatalogCall {
  /** Đường dẫn BaseAPI, vd `api/organize/GetsysDepartList`. */
  path: string;
  /** Tên endpoint ghi vào `source.endpoint`, vd `GetsysDepartList`. */
  name: string;
  /** Có gửi OrganizeId top-level không (endpoint yêu cầu). */
  withOrganizeId: boolean;
}

/**
 * Gọi 1 endpoint danh mục bằng app-token His.NextJS → HIS.BaseAPI.
 * KHÔNG bao giờ trả token ra ngoài, KHÔNG log token.
 * Ném ApiError khi upstream lỗi — route map thành `{ok:false, kind}`.
 *
 * dot-2289 fail-closed Data=null: cả 6 endpoint qua fetchCatalog
 * (GetsysStaffDutyList/GetsysDepartList/GetsysPatiAreaList/
 * GetsysWardDeptRelation — OrgServiceController.cs:59,75,91,155;
 * GetsysNationalityList/GetsysNationList — SystemController.cs:115,
 * 126) đều BusResult<List<entity/VO>>: OrganizeId trắng → FAIL
 * (api-client ném theo code != SUCCESS trước schema), còn lại
 * SUCCESS Data=List từ service (GetStaffDutyListByOrganizeId/
 * GetList/GetbqList qua GetByWhereWithAttr/FindAllWithAttr
 * ToListAsync, GetWardbyDept/GetgjList/GetmzList qua
 * GetListBySqlQuery SqlQueryAsync — SugarRepository.cs:466,497,
 * 571 luôn List, rỗng thật là []). KHÔNG endpoint nào có nhánh
 * Data=null+SUCCESS như menu (BaseApiMenuRowsSchema giữ nguyên).
 * Trước đây .nullable() + rows ?? [] biến SUCCESS lệch spec
 * thành danh mục rỗng giả; nay Data null/thiếu/không mảng/dòng
 * rác ném lỗi để route trả 502 tường minh qua catalogError.
 * Rỗng thật [] và field nullable/optional của rowSchema giữ nguyên
 * (DepartSchema siết field-level riêng ở dot-2316).
 */
export async function fetchCatalog<T>(
  operator: OperatorModel,
  call: CatalogCall,
  rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>,
): Promise<T[]> {
  const organizeId = call.withOrganizeId ? resolveOrganizeId(operator) : '';
  if (call.withOrganizeId && !organizeId) {
    throw new ApiError('Phiên đăng nhập thiếu thông tin cơ sở', { code: 'NO_ORGANIZE', status: 401 });
  }
  const token = await getCatalogAppToken();
  return baseApi().post(
    `/${call.path.replace(/^\/+/, '')}`,
    catalogEnvelope(call.withOrganizeId ? organizeId : undefined),
    baseApiTypedRows(rowSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
}

/* ---- Response chuẩn (hợp đồng với dot-55 — không đổi shape) ---- */

/** Lấy operator từ session BFF; null khi chưa login/hết hạn. */
export function getCatalogOperator(req: NextRequest): OperatorModel | null {
  return getSession(req.cookies.get(SESSION_COOKIE)?.value);
}

/** Response 401 chuẩn khi chưa login (dùng chung cho mọi route danh mục). */
export function catalogUnauthorized(): NextResponse {
  return NextResponse.json(
    { ok: false, error: 'Phiên đăng nhập không hợp lệ', kind: 'AUTH' },
    { status: 401 },
  );
}

export function catalogOk(
  data: unknown[],
  endpoint: string,
  extra?: Record<string, unknown>,
  keep?: ReadonlySet<string>,
): NextResponse {
  return NextResponse.json({
    ok: true,
    // dot-1376: strip denylist payload danh mục (organizeId/topOrganizeId... không cột nào dùng); khoa-phong giữ organizeId qua keep.
    data: stripCisSensitive(data, keep),
    total: data.length,
    source: { endpoint },
    ...extra,
  });
}

/** Map lỗi upstream/auth thành `{ok:false, error, kind, detail?}`. */
export function catalogError(e: unknown, label: string): NextResponse {
  if (e instanceof ApiError && (e.status === 401 || e.code === 40000 || e.code === 40001)) {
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
