import { z } from 'zod';
import { ApiClient } from '@his-next/api-client';
import { formatDotNetTimestamp } from '@his-next/shared-types';
import { authCenterUrl, baseApiUrl } from './env';
import { pickOrganizeId } from './catalog';
import { baseApiTypedRows } from './baseapi';

/**
 * Client BFF cho danh mục khoa/khu bệnh — dot-79 (#77, portal Sett), CHỈ ĐỌC.
 *
 * Luồng xác thực (đã verify bằng probe-gate 2026-12-13 ~07:55 ICT,
 * `tmp-dot79-probe/probe-results-2.json` + `probe-results-3.json`):
 * - GetsysDepartList / GetsysPatiAreaList / GetsysWardDeptRelation: BaseAPI
 *   7001 bằng **app-token** AuthCenter 8015 `POST /api/Auth/GetAppToken`
 *   `{AppId:"His.NextJS", Data:"HIS.BaseAPI"}` → JWT, TTL 1h.
 *   Token CHỈ giữ trong bộ nhớ (cache in-memory theo `exp`),
 *   KHÔNG ghi file/log/commit, KHÔNG trả ra browser.
 *   KHÔNG cần JWT user, KHÔNG cần login để gọi upstream; BFF route
 *   vẫn yêu cầu session như các trang khác.
 * - Envelope BaseAPI cho endpoint danh mục: `{AppId:"His.NextJS",
 *   Timestamp ISO8601, OrganizeId}` (mẫu `ward-bed.ts` dot-78 — KHÔNG
 *   bọc `Data`, đã probe 18 khoa / 3 khu / 4 quan hệ).
 *
 * GIỚI HẠN THẬT (đọc code vendor + probe, KHÔNG bịa):
 * - GetsysWardDeptRelation chỉ nhận OrganizeId, KHÔNG lọc theo DeptId
 *   (bug vendor: `GetWardbyDept(OrganizeId, null, null)` — dot-78).
 * - 1 khu có thể gắn với NHIỀU khoa (demo: khu 00000012 "Khu 1 Khoa Noi"
 *   gắn cả KS01 Khoa Noi lẫn KS09 Khoa Noi tru tong hop) — BN nội trú ở
 *   khu đó được đếm ở cả 2 widget khoa, UI ghi rõ (xem admin-ops-dashboard.ts).
 * - KHÔNG có endpoint đọc tổng số giường / trạng thái giường (xem
 *   blocked.ts `bed-occupancy-pct`) nên không tính % lấp đầy.
 */

export const ADMIN_OPS_APP_ID = 'His.NextJS';
export const BASE_API_LICENSE = 'HIS.BaseAPI';

let _authClient: ApiClient | null = null;
function authClient(): ApiClient {
  _authClient ??= new ApiClient({ baseUrl: authCenterUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _authClient;
}

let _baseClient: ApiClient | null = null;
function baseClient(): ApiClient {
  _baseClient ??= new ApiClient({ baseUrl: baseApiUrl(), timeoutMs: 15000, maxRetries: 1 });
  return _baseClient;
}

/** Đọc `exp` (giây epoch) từ payload JWT — chỉ đọc hạn để xin lại, KHÔNG verify chữ ký. */
export function decodeJwtExp(token: string): number | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3 || !parts[1]) return null;
    const payload = JSON.parse(
      Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'),
    ) as { exp?: unknown };
    // dot-1633: exp=1e999 parse thành Infinity -> cache token vô hạn,
    // không bao giờ xin lại sau khi token thật hết hạn; exp âm/0 cũng
    // không phải hạn thật. Chỉ số hữu hạn >0 mới là exp.
    const exp = (payload as { exp?: unknown } | null)?.exp;
    return typeof exp === 'number' && Number.isFinite(exp) && exp > 0 ? exp : null;
  } catch {
    return null;
  }
}

// dot-1764: allowlist `.strip()` như users dot-1754 — chỉ Token được
// dùng, field lạ vendor trả thêm không giữ trong bộ nhớ server/BFF.
const AppTokenSchema = z.object({ Token: z.string().min(1) }).strip();

interface CachedAppToken {
  token: string;
  expiresAtMs: number;
}
let cachedAppToken: CachedAppToken | null = null;

/** App-token target HIS.BaseAPI; tự xin lại khi hết hạn (theo `exp`, xin lại trước 60s). */
export async function getAppToken(): Promise<string> {
  if (cachedAppToken && cachedAppToken.expiresAtMs - Date.now() > 60_000) return cachedAppToken.token;
  const res = await authClient().post(
    '/api/Auth/GetAppToken',
    { AppId: ADMIN_OPS_APP_ID, Data: BASE_API_LICENSE },
    AppTokenSchema,
  );
  // dot-1637: Token toàn khoảng trắng qua min(1) rồi cache/gửi Bearer
  // trắng; token thật có khoảng trắng quanh phải trim như hosp dot-1633.
  const token = res.Token.trim();
  if (!token) throw new Error('API gốc cấp mã truy cập không hợp lệ');
  const exp = decodeJwtExp(token);
  cachedAppToken = { token, expiresAtMs: exp ? exp * 1000 : Date.now() + 60_000 };
  return token;
}

/** Envelope BaseAPI cho endpoint danh mục khoa/khu (probe đã verify). */
export function adminOpsEnvelope(organizeId: string) {
  return { AppId: ADMIN_OPS_APP_ID, Timestamp: formatDotNetTimestamp(), OrganizeId: pickOrganizeId(organizeId) };
}

// ---------------------------------------------------------------------------
// Schemas — khớp đúng field response thật đã probe; field-level strict
// dot-2301 (xem dưới). dot-1764: `.strip()` allowlist
// thay `.passthrough()` — consumer (DepartmentCatalog/AdminOps/filterByOrg)
// chỉ đọc đúng field đã khai, field lạ/nhạy cảm vendor trả thêm không lọt
// về browser qua BFF danh-muc/khoa|khu-benh|khu-theo-khoa.
// ---------------------------------------------------------------------------

// dot-2301 (partial-fix253, dong residual field-level verify293;
// mau web-mrms Department dot-2299 + ChargeItem dot-2298): spec
// .NET doi chieu truc tiep tung endpoint/VO/entity, probe
// read-only 2026-12-21 qua rs2-sql.sh (NewtouchHIS_Base):
// - GetsysDepartList (OrgServiceController.cs:75-82) SUCCESS
//   Data=List<SysDepartmentEntity> tu SysDepartmentDmnService
//   .GetList (cs:22-25) -> FindAllWithAttr KHONG loc zt/OrganizeId
//   (keyword=OrganizeId bi bo qua): reachable = TOAN BO
//   Sys_Department moi org, ke ca zt='0' neu co (zt khong enum
//   '1'). Entity SysDepartmentEntity.cs KHONG [Required]: Id PK
//   String (cs:15-16), OrganizeId/TopOrganizeId/Name/Code String
//   (cs:21,26,36,41), mzzybz Int32 (cs:51), yjbz Boolean (cs:56),
//   zt String (cs:86); ParentId/py/zxks/ybksbm/zlks String
//   (cs:31,46,91,96,111). Probe toan bo 18 dong (ca 18 zt='1'):
//   cot NOT NULL Id/OrganizeId/TopOrganizeId/Name/Code/zt +
//   mzzybz tinyint + yjbz bit, null/trang=0/18 tung field
//   (mzzybz 0/2, yjbz 0:15/1:3); cot nullable ParentId null
//   18/18, ybksbm null/trang 1/18, py/zxks/zlks 0/18 nhung cot
//   YES nullable nen KHONG siet req.
// - GetsysPatiAreaList (OrgServiceController.cs:91-98) SUCCESS
//   Data=List<SysWardVEntity> tu SysWardDmnService.GetbqList
//   (cs:17-21) GetByWhereWithAttr(zt='1' && OrganizeId=org) tren
//   view V_S_xt_bq (= SELECT bqId,bqCode,bqmc,OrganizeId,py,zt
//   FROM xt_bq). Entity SysWardVEntity.cs: bqId int (cs:14),
//   bqCode/bqmc/OrganizeId/py/zt string (cs:15-19), KHONG
//   [Required]. Probe reachable zt='1' moi org: 3 dong/1 org,
//   cot xt_bq tat ca NOT NULL (bqId int, bqCode/bqmc/OrganizeId/
//   py varchar, zt char), null/trang=0/3 tung field, bqId 1..3.
// - GetsysWardDeptRelation (OrgServiceController.cs:155-162)
//   SUCCESS Data=List<SysDepartmentWardRelationVO> tu
//   SysWardDmnService.GetWardbyDept(org,null,null) (cs:29-48):
//   SQL select a.bqCode bq, a.bqmc, c.Code ks, c.Name ksmc FROM
//   xt_bq a LEFT JOIN Sys_DepartmentWardRelation b (zt='1') LEFT
//   JOIN Sys_Department c (zt='1') WHERE a.OrganizeId=@org AND
//   a.zt='1'. VO SysDepartmentWardRelationVO.cs: ks/ksmc/kspy/
//   bq/bqmc/bqpy string (cs:5-10) KHONG [Required]; kspy/bqpy
//   KHONG duoc select nen luon null/thieu. Probe SQL goc moi org:
//   4 dong/1 org, bq/bqmc (xt_bq NOT NULL) null/trang=0/4,
//   ks/ksmc null=0/4 trong demo nhung LEFT JOIN nen khu chua gan
//   khoa cho ks/ksmc null THAT o benh vien that -> strictNullable,
//   khong req.
// Nay reqStr/reqInt/boolean cho field NOT NULL da chung minh,
// strictNullableStr cho cot nullable/LEFT JOIN/khong-select
// (null/thieu/trang giu nguyen, sai kieu fail-closed thay ep
// chuoi/nuot null cua optStr/optNum/looseStr/looseCode cu —
// 4 guard cu bi loai, chi 3 schema nay dung). Dong {}/all-null/
// thieu/null/trang/sai kieu field bat buoc nem o schema -> route
// /api/danh-muc/khoa|khu-benh|khu-theo-khoa 502 tuong minh thay
// 200 danh muc thieu ma/ten/org gia; [] rong that giu nguyen o
// tang rows dot-2293. Duong svc getDepartList baseapi.ts
// (SysDepartmentSchema shared-types) la residual rieng, da dong
// dot-2330 (mau dot-2299 admin/catalog vs dot-2300 svc).
// dot-2332 (partial-fix284, verify324; residual verify322/323):
// DepartmentSchema tren moi khai 13/20 field entity, .strip()
// nuot creatorCode/createTime/lastModifyTime/lastModifierCode/
// px/iscz/ybksbm2 khong validate. Spec doi chieu truc tiep:
// caller getDepartList duoi day -> GetsysDepartList
// (OrgServiceController.cs:74-83) SUCCESS vo dieu kien
// Data=List<SysDepartmentEntity> day du 20 field (khong
// subset/VO), SysDepartmentDmnService.cs:22-25 khong loc zt/org;
// entity CreatorCode String (cs:61) + CreateTime DateTime
// (cs:66) non-nullable, LastModifyTime DateTime? (cs:71),
// LastModifierCode String (cs:76), px Int32? (cs:81), iscz
// String (cs:101), ybksbm2 String (cs:106). Probe
// Sys_Department 18 dong ke thua dot-2315..2331:
// creatorCode/createTime cot NOT NULL null/trang 0/18;
// lastModifyTime/lastModifierCode null 7/18, px/iscz/ybksbm2
// null 18/18 (cot YES nullable). Nay creatorCode/createTime
// reqStr (thieu/null/trang/sai kieu fail-closed),
// lastModifyTime/lastModifierCode/iscz/ybksbm2
// strictNullableStr + px nullableInt (null/thieu/trang giu, sai
// kieu fail) — du 20/20 field; [] rong that, zt='0', strip
// field la giu nguyen.
const reqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'chuoi bat buoc khong duoc trang');
const reqInt = z.number().int().min(-2147483648).max(2147483647);
const strictNullableStr = z.string().nullable().optional();
const nullableInt = reqInt.nullable().optional();

/** 1 khoa/phong — GetsysDepartList (field-level dot-2301). */
export const DepartmentSchema = z
  .object({
    id: reqStr,
    code: reqStr,
    name: reqStr,
    organizeId: reqStr,
    topOrganizeId: reqStr,
    parentId: strictNullableStr,
    py: strictNullableStr,
    zt: reqStr,
    // Ma BHYT, khoa thuc hien/dieu tri (cot nullable), ngoai-noi
    // tru mzzybz + khoa cap cuu yjbz (NOT NULL, probe dot-2301).
    ybksbm: strictNullableStr,
    zxks: strictNullableStr,
    zlks: strictNullableStr,
    mzzybz: reqInt,
    yjbz: z.boolean(),
    // dot-2332: du 20/20 field entity (spec/probe o tren).
    creatorCode: reqStr,
    createTime: reqStr,
    lastModifyTime: strictNullableStr,
    lastModifierCode: strictNullableStr,
    iscz: strictNullableStr,
    ybksbm2: strictNullableStr,
    px: nullableInt,
  })
  .strip();
export type Department = z.infer<typeof DepartmentSchema>;

/** 1 khu benh — GetsysPatiAreaList (field-level dot-2301). */
export const PatiAreaSchema = z
  .object({
    bqId: reqInt,
    bqCode: reqStr,
    bqmc: reqStr,
    organizeId: reqStr,
    py: reqStr,
    zt: reqStr,
  })
  .strip();
export type PatiArea = z.infer<typeof PatiAreaSchema>;

/** 1 quan he khoa-khu — GetsysWardDeptRelation (dot-2301). */
export const WardDeptRelationSchema = z
  .object({
    // ks/ksmc LEFT JOIN (khu chua gan khoa = null that),
    // kspy/bqpy khong duoc select (luon null/thieu).
    ks: strictNullableStr,
    ksmc: strictNullableStr,
    kspy: strictNullableStr,
    bq: reqStr,
    bqmc: reqStr,
    bqpy: strictNullableStr,
  })
  .strip();
export type WardDeptRelation = z.infer<typeof WardDeptRelationSchema>;

// dot-2293 (partial-fix245, đóng residual verify283/284; mẫu
// web-base-hosp dot-2198 requireWardBedRows + web-base-web
// dot-2282 cùng 3 endpoint): spec .NET trực tiếp
// OrgServiceController.cs — GetsysDepartList cs:74-83,
// GetsysPatiAreaList cs:90-98, GetsysWardDeptRelation cs:154-162:
// OrganizeId trắng → FAIL (ApiClient ném theo code), còn lại
// SUCCESS vô điều kiện với Data = List service, KHÔNG nhánh
// SUCCESS+Data null (khác menu SystemController.cs:52 null là
// rỗng thật — không chạm ở đây). Service luôn List, 0 dòng là []:
// SysDepartmentDmnService.cs:22-25 GetList = FindAllWithAttr
// (SugarRepository.cs:466-469 Queryable.ToListAsync);
// SysWardDmnService.cs:17-21 GetbqList = GetByWhereWithAttr
// (SugarRepository.cs:497-500 ToListAsync); SysWardDmnService.cs:
// 29,44-48 GetWardbyDept = GetListBySqlQuery (SugarRepository.cs:
// 571-579 SqlQueryAsync). Trước đây .nullable() + `rows ?? []`
// nuốt SUCCESS Data=null (lệch spec) thành danh mục rỗng giả,
// BFF danh-muc/khoa|khu-benh|khu-theo-khoa trả 200 total=0 thay
// vì 502. BusResultSchema bọc data .nullable().optional() ở tầng
// envelope nên bỏ .nullable() chưa đủ: SUCCESS+null vẫn lọt qua
// ApiClient thành null đội lốt T[] — guard dưới chặn tường minh.
// [] rỗng thật giữ nguyên. Field-level đã siết ở dot-2301 trên.
export function requireAdminOpsRows<T>(rows: T[] | null | undefined, kind: string): T[] {
  if (!Array.isArray(rows)) {
    throw new Error(`Dữ liệu ${kind} không hợp lệ: SUCCESS phải trả danh sách (rỗng thật là [])`);
  }
  return rows;
}

/** Khoa/phòng — GetsysDepartList qua BaseAPI bằng app-token. */
export async function getDepartList(organizeId: string): Promise<Department[]> {
  const token = await getAppToken();
  // dot-2075/2084: schema transform input unknown — T là OUTPUT (post dot-2081), không cast.
  const rows = await baseClient().post<Department[]>(
    '/api/organize/GetsysDepartList',
    adminOpsEnvelope(organizeId),
    baseApiTypedRows(DepartmentSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return requireAdminOpsRows(rows, 'khoa/phòng');
}

/** Khu bệnh — GetsysPatiAreaList qua BaseAPI bằng app-token. */
export async function getPatiAreas(organizeId: string): Promise<PatiArea[]> {
  const token = await getAppToken();
  const rows = await baseClient().post<PatiArea[]>(
    '/api/organize/GetsysPatiAreaList',
    adminOpsEnvelope(organizeId),
    baseApiTypedRows(PatiAreaSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return requireAdminOpsRows(rows, 'khu bệnh');
}

/** Quan hệ khoa–khu — GetsysWardDeptRelation qua BaseAPI bằng app-token. */
export async function getWardDeptRelations(organizeId: string): Promise<WardDeptRelation[]> {
  const token = await getAppToken();
  const rows = await baseClient().post<WardDeptRelation[]>(
    '/api/organize/GetsysWardDeptRelation',
    adminOpsEnvelope(organizeId),
    baseApiTypedRows(WardDeptRelationSchema),
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return requireAdminOpsRows(rows, 'quan hệ khoa–khu');
}
