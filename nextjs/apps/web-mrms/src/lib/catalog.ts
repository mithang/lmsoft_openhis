import { z } from 'zod';
import type { OperatorModel } from '@his-next/shared-types';

// dot-2299 (partial-fix251, đóng residual field-level dot-2290;
// mẫu ChargeItem web-mrms dot-2297/web-or dot-2273): spec .NET
// đối chiếu trực tiếp — OrgServiceController.GetsysDepartList
// (HIS.BaseAPI/Controllers/OrgServiceController.cs:75-82) SUCCESS
// Data=List<SysDepartmentEntity> từ SysDepartmentDmnService
// .GetList (SysDepartmentDmnService.cs:22-25) → FindAllWithAttr
// (SugarRepository.cs:466-468 Queryable<T>().ToListAsync()) KHÔNG
// lọc zt/OrganizeId: reachable là TOÀN BỘ Sys_Department mọi org
// (kể cả zt='0' nếu có ở bệnh viện thật — zt không enum '1').
// Entity SysDepartmentEntity.cs (NewtouchHIS.Base.Domain/Entity/
// Organize, Nullable enable ở csproj:6, KHÔNG [Required] nào):
// Id String PK (cs:15-16), OrganizeId/TopOrganizeId/Name/Code
// String (cs:21,26,36,41), mzzybz Int32 (cs:51), yjbz Boolean
// (cs:56), zt String (cs:86) — đều non-nullable; ParentId/py/
// zxks/ybksbm/zlks String (cs:31,46,91,96,111) nhưng cột DB
// nullable. Probe read-only 2026-12-21 (NewtouchHIS_Base.dbo.
// Sys_Department, toàn bộ 18 dòng, cả 18 zt='1' nên subset
// zt='1' trùng toàn tập): cột NOT NULL Id/OrganizeId/
// TopOrganizeId/Name/Code/zt (varchar/char) + mzzybz tinyint +
// yjbz bit, null/trắng = 0/18 từng field (mzzybz giá trị 0/2,
// yjbz 0:15/1:3); cột nullable ParentId null 18/18, ybksbm null
// 1/18, py/zxks/zlks null/trắng 0/18 nhưng cột YES nullable nên
// KHÔNG siết req (dữ liệu thật có thể null). Nay reqStr/reqInt/
// boolean cho field NOT NULL đã chứng minh, strictNullableStr
// cho field cột nullable (null/thiếu/trắng giữ nguyên, sai kiểu
// fail-closed thay ép chuỗi/nuốt null của optStr/looseStr/
// looseCode cũ — 3 guard cũ bị loại, chỉ DepartmentSchema dùng).
// Dòng {}/thiếu/null/trắng/sai kiểu field bắt buộc ném ở schema
// → route /api/danh-muc/khoa 502 tường minh thay 200 khoa thiếu
// mã/tên/org giả; [] rỗng thật giữ nguyên ở tầng rows dot-2290.
// dot-2326 (partial-fix278, verify318; họ catalog base-web
// dot-2315/cis dot-2316/emr dot-2317/base-hosp dot-2318 + svc
// SysDepartment web-mrms dot-2325): đóng residual dot-2299 để
// lại — schema trên mới khai 13/20 field entity, creatorCode/
// createTime/lastModifyTime/lastModifierCode/px/iscz/ybksbm2
// passthrough không validate. Spec đối chiếu trực tiếp:
// OrgServiceController.cs:74-83 SUCCESS vô điều kiện
// Data=List<SysDepartmentEntity> đầy đủ 20 field;
// SysDepartmentDmnService.cs:22-25 FindAllWithAttr không lọc
// zt/org; entity Center CreatorCode String (cs:61) +
// CreateTime DateTime (cs:66) non-nullable, LastModifyTime
// DateTime? (cs:71), LastModifierCode String (cs:76), px
// Int32? (cs:81), iscz String (cs:101), ybksbm2 String
// (cs:106). Probe Sys_Department 18 dòng kế thừa
// dot-2315..2325: creatorCode/createTime cột NOT NULL
// null/trắng 0/18; lastModifyTime/lastModifierCode null
// 7/18, px/iscz/ybksbm2 null 18/18 (cột YES nullable). Nay
// creatorCode/createTime reqStr (thiếu/null/trắng/sai kiểu
// fail-closed), lastModifyTime/lastModifierCode/iscz/
// ybksbm2 strictNullableStr + px nullableInt (null/thiếu/
// trắng giữ, sai kiểu fail) — đủ 20/20 field; [] rỗng thật,
// zt='0', passthrough field lạ giữ nguyên.
const reqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'chuỗi bắt buộc không được trắng');
const reqInt = z.number().int().min(-2147483648).max(2147483647);
const strictNullableStr = z.string().nullable().optional();
const nullableInt = reqInt.nullable().optional();

/** 1 khoa/phòng — GetsysDepartList (field-level dot-2299). */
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
    // Mã BHYT, khoa thực hiện/điều trị (cột nullable), ngoại-nội
    // trú mzzybz + khoa cấp cứu yjbz (NOT NULL, probe dot-2299).
    ybksbm: strictNullableStr,
    zxks: strictNullableStr,
    zlks: strictNullableStr,
    mzzybz: reqInt,
    yjbz: z.boolean(),
    creatorCode: reqStr,
    createTime: reqStr,
    lastModifyTime: strictNullableStr,
    lastModifierCode: strictNullableStr,
    iscz: strictNullableStr,
    ybksbm2: strictNullableStr,
    px: nullableInt,
  })
  .passthrough();
export type Department = z.infer<typeof DepartmentSchema>;

/**
 * Hàm thuần cho danh mục khoa MRMS — dot-118 #129, copy rút gọn mẫu
 * catalog dot-124 (web-base-hosp). CHỈ ĐỌC.
 *
 * GIỚI HẠN THẬT (probe dot-118 (kế thừa research-14 14e), 2026-12-14): BaseAPI
 * `GetsysDepartList` trả TOÀN BỘ khoa zt=1 mọi tổ chức (18 dòng = 17 org
 * demo + 1 org khác; service bỏ qua OrganizeId trong envelope) nên BFF
 * PHẢI tự lọc theo org của user bằng `filterByOrg`. Mọi dòng có chung
 * `topOrganizeId` nên lọc theo `organizeId` của user mới ra đúng 17 —
 * `resolveOrganizeId` ưu tiên `operator.organizeId` trước `topOrganizeId`.
 */

// dot-2067: org chỉ-khoảng-trắng/đệm/rác runtime từng chặn
// topOrganizeId thật qua `??` rồi lọc khoa theo org trắng (mất hết
// dòng có org) — lấy chuỗi không trống đầu tiên, trim đệm cột char.
const orgText = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

/** OrganizeId của user trong session (ưu tiên org trực tiếp, fallback top). */
export function resolveOrganizeId(operator: OperatorModel): string {
  return orgText(operator.organizeId) || orgText(operator.topOrganizeId);
}

type OrgRow = Record<string, unknown>;

/**
 * Lọc danh mục theo org của user: giữ dòng có `organizeId` hoặc
 * `topOrganizeId` trùng org user (không phân biệt hoa/thường).
 * Dòng không có cả hai cột thì giữ lại (không đủ thông tin để loại).
 * Org rỗng → trả nguyên danh sách (không lọc lén).
 */
export function filterByOrg<T extends OrgRow>(rows: T[], organizeId: string): T[] {
  // dot-2067: org đệm/trắng hai phía phải trim trước so khớp; dòng
  // org trắng = không có thông tin (giữ lại) thay vì bị loại oan.
  const want = orgText(organizeId).toLowerCase();
  if (!want) return rows;
  return rows.filter((r) => {
    const org = orgText(r['organizeId']).toLowerCase() || null;
    const top = orgText(r['topOrganizeId']).toLowerCase() || null;
    if (!org && !top) return true;
    return org === want || top === want;
  });
}

/** Bỏ dấu tiếng Việt để tìm kiếm client-side không cần gõ dấu. */
export function foldVi(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

/** Tìm khoa client-side theo mã / tên / mã vần (py) / mã BHYT (ybksbm). */
export function searchDepartments(rows: Department[], keyword: string): Department[] {
  const kw = foldVi(keyword);
  if (!kw) return rows;
  return rows.filter((r) =>
    [r.code, r.name, r.py, r.ybksbm].some((v) => typeof v === 'string' && foldVi(v).includes(kw)),
  );
}

/** Sắp xếp khoa theo mã rồi tên (ổn định, không đổi mảng gốc). */
export function sortDepartments(rows: Department[]): Department[] {
  // dot-2067: String(code/name) biến mảng ['KS01'] thành khóa 'KS01'
  // giả, object thành '[object Object]', bool thành 'true' khi dữ
  // liệu runtime lệch schema — chỉ chuỗi thật (trim) mới là khóa,
  // mã 'Infinity'/'NaN' dạng chữ coi như thiếu mã.
  const codeKey = (v: unknown): string => {
    const s = orgText(v);
    return /^[+-]?(Infinity|NaN)$/.test(s) ? '' : s;
  };
  return [...rows].sort((a, b) => {
    const byCode = codeKey(a.code).localeCompare(codeKey(b.code), 'vi');
    if (byCode !== 0) return byCode;
    return orgText(a.name).localeCompare(orgText(b.name), 'vi');
  });
}

/** Nhãn cờ 0/1 vendor (zxks khoa thực hiện, zlks khoa điều trị...): khác → mã gốc. */
export function flagLabel(v: unknown): string {
  // dot-2056: mã đệm trim; mảng ['1']/object/Infinity/trắng trước đây
  // thành 'Mã 1'/'Mã [object Object]'/'Mã Infinity' — nay coi như thiếu.
  // dot-2067: 'Infinity'/'NaN' dạng chữ còn lọt thành 'Mã Infinity'.
  const raw = typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
  const code = /^[+-]?(Infinity|NaN)$/.test(raw) ? '' : raw;
  if (code === '1' || v === true) return 'Có';
  if (code === '0' || v === false) return 'Không';
  return code === '' ? '—' : `Mã ${code}`;
}
