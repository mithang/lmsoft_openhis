import { z } from 'zod';

/**
 * Phần dùng chung CLIENT-SAFE của sơ đồ giường (dot-2122).
 *
 * Tách khỏi `ward-bed.ts` (server-only: import `baseapi.ts` ->
 * `node:crypto`, env, app-token) vì `WardBedClient.tsx` ('use client')
 * chỉ cần types/schema/hàm thuần dưới đây. Import client vào
 * `ward-bed.ts` kéo `node:crypto` vào client bundle và làm
 * `next build` fail `UnhandledSchemeError: node:crypto`.
 * File này KHÔNG được import baseapi/env/node:* — chỉ zod thuần.
 * `ward-bed.ts` re-export toàn bộ để route/test server giữ nguyên API.
 */

// ---------------------------------------------------------------------------
// Schemas — khớp đúng field response thật đã probe (`.passthrough()`).
// dot-2223 (verify215 partial-fix175, đóng residual field-level
// optStr/optNum/looseStr của cụm ward-bed BaseAPI; tiền lệ dot-2221
// notice): đối chiếu spec .NET trực tiếp —
// - GetsysPatiAreaList (OrgServiceController.cs:91-98) ->
//   BusResult<List<SysWardVEntity>>; SysWardDmnService.GetbqList
//   lọc `zt == "1" && OrganizeId == orgId` (orgId không trắng do
//   controller chặn trước), SysWardVEntity: int bqId (PK ở
//   SysWardEntity/xt_bq) non-nullable, string bqCode/bqmc/
//   OrganizeId (JSON camelCase organizeId)/py/zt, không [Required]
//   cho bqCode/bqmc/py và view V_S_xt_bq có thể null các cột đó
//   (fixture probe py null) -> bqId/organizeId/zt reqInt/reqStr,
//   còn lại chuỗi-nullable strict kiểu.
// - GetsysWardDeptRelation (OrgServiceController.cs:155-162) ->
//   List<SysDepartmentWardRelationVO> (mọi field string);
//   GetWardbyDept SQL chỉ select a.bqCode bq, a.bqmc, c.Code ks,
//   c.Name ksmc với LEFT JOIN Sys_DepartmentWardRelation +
//   Sys_Department -> ks/ksmc null hợp lệ khi khu chưa gắn khoa,
//   kspy/bqpy không được select -> luôn null/thiếu hợp lệ,
//   bq/bqmc lấy từ xt_bq không có [Required]/NOT NULL chứng minh
//   được -> mọi field chuỗi-nullable strict kiểu, null/thiếu/
//   trắng giữ nguyên.
// Trước đây các field trên qua optStr/optNum/looseStr: số ở field
// string bị ép thành chuỗi giả, bool/number/null ở zt được giữ,
// bqId lẻ/chuỗi-số/thiếu bị nuốt thành null — BFF khu-benh/
// khu-theo-khoa trả 200 dòng thiếu định danh/trạng thái giả. Nay
// sai kiểu/thiếu field bắt buộc fail-closed ở schema (ApiClient
// ném -> route trả 502 tường minh); [] rỗng thật giữ nguyên
// (dot-2198 requireWardBedRows).
// Residual giữ nguyên có chủ đích: InHosPatientRowSchema (Sett.API
// PatientAnonService SQL thô -> Dictionary, kiểu cột xb/zybz/...
// không có entity chứng minh, chỉ có fixture probe chuỗi) vẫn
// optStr/optNum; envelope Sett msg/sub_* ở ward-bed.ts vẫn
// wardBedOptStr.
// ---------------------------------------------------------------------------

const reqStr = z
  .string()
  .refine((v) => v.trim().length > 0, 'chuỗi bắt buộc không được trắng');
const reqInt = z.number().int().min(-2147483648).max(2147483647);
// Chuỗi nullable đúng kiểu .NET string: null/thiếu/trắng giữ
// nguyên, sai kiểu (số/bool/object/mảng) fail-closed thay vì ép
// chuỗi giả hoặc nuốt thành null.
const nullableStr = z.string().nullable().optional();
// dot-2075 (mẫu dot-2073/2074): chỉ chuỗi thật (nguyên văn) + số hữu
// hạn mới thành chuỗi — bool/Infinity/NaN từng thành mã/tên giả
// ('true'/'Infinity'), object/mảng từng ném vỡ cả danh sách vì 1 dòng.
// Sai kiểu thành null (thiếu), null/thiếu giữ nguyên.
export const wardBedOptStr = z
  .unknown()
  .optional()
  .transform((v): string | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
        ? String(v)
        : null,
  );
// dot-2075: chỉ số hữu hạn thật giữ nguyên — Infinity/NaN từng lọt
// thành giá/tỉ lệ/điểm giả (JSON hóa null lặng lẽ), chuỗi/bool/
// object/mảng từng ném vỡ cả danh sách. Sai kiểu thành null.
const optNum = z
  .unknown()
  .optional()
  .transform((v): number | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'number' && Number.isFinite(v)
        ? v
        : null,
  );

/** 1 khu bệnh — GetsysPatiAreaList, 3 dòng probe. */
export const PatiAreaSchema = z
  .object({
    bqId: reqInt,
    bqCode: nullableStr,
    bqmc: nullableStr,
    organizeId: reqStr,
    py: nullableStr,
    zt: reqStr,
  })
  .passthrough();
export type PatiArea = z.infer<typeof PatiAreaSchema>;

/** 1 quan hệ khoa–khu — GetsysWardDeptRelation, 4 dòng probe. */
export const WardDeptRelationSchema = z
  .object({
    ks: nullableStr,
    ksmc: nullableStr,
    kspy: nullableStr,
    bq: nullableStr,
    bqmc: nullableStr,
    bqpy: nullableStr,
  })
  .passthrough();
export type WardDeptRelation = z.infer<typeof WardDeptRelationSchema>;

/** 1 BN nội trú — InHosPatientQuery, 1 dòng probe (zyh 01000). */
export const InHosPatientRowSchema = z
  .object({
    zyh: wardBedOptStr,
    xm: wardBedOptStr,
    xb: wardBedOptStr,
    zybz: wardBedOptStr,
    brxzmc: wardBedOptStr,
    kh: wardBedOptStr,
    nl: wardBedOptStr,
    cw: wardBedOptStr,
    ryrq: wardBedOptStr,
    cyrq: wardBedOptStr,
    bqmc: wardBedOptStr,
    zyts: optNum,
  })
  .passthrough();
export type InHosPatientRow = z.infer<typeof InHosPatientRowSchema>;

// ---------------------------------------------------------------------------
// Hàm thuần (unit-test được): join BN → khu, ô giường đang có BN.
// 5 trạng thái giường chuẩn: chỉ "occupied" (Đang có BN) có dữ liệu thật;
// Trống / Đã gán / Đang dọn / Khóa–Bảo trì KHÔNG có endpoint đọc nên không
// tạo ô giường giả cho các trạng thái đó.
// ---------------------------------------------------------------------------

export const BED_STATUSES = [
  { key: 'occupied', label: 'Đang có BN', hasData: true },
  { key: 'empty', label: 'Trống', hasData: false },
  { key: 'assigned', label: 'Đã gán', hasData: false },
  { key: 'cleaning', label: 'Đang dọn', hasData: false },
  { key: 'locked', label: 'Khóa / Bảo trì', hasData: false },
] as const;
export type BedStatusKey = (typeof BED_STATUSES)[number]['key'];

export interface BedCell {
  zyh: string;
  cw: string;
  xm: string | null;
  bqmc: string | null;
  status: 'occupied';
}

/** Đếm BN (giường đang có BN) theo khu — join theo tên khu `bqmc` (BN không có `bqCode`).
 * dot-1932: widget khu map areas nguyen van nen khu trung/dem trang
 * thanh widget trung dem lai cung so BN, khu ma trang thanh widget
 * gia khong chon duoc o dropdown (dot-1924 da bo khoi dropdown).
 * Dedupe theo bqCode da trim giu khu dau (nhu dropdown +
 * patientsInArea find dau), bo ma trang, bqCode tra ve da trim,
 * khong gop hoa/thuong. */
export function countPatientsByArea(
  patients: InHosPatientRow[],
  areas: PatiArea[],
): { area: PatiArea; count: number }[] {
  const byName = new Map<string, number>();
  for (const p of patients) {
    const name = (p.bqmc ?? '').trim();
    if (name) byName.set(name, (byName.get(name) ?? 0) + 1);
  }
  const seen = new Set<string>();
  const out: { area: PatiArea; count: number }[] = [];
  for (const area of areas) {
    const code = (area.bqCode ?? '').trim();
    if (!code || seen.has(code)) continue;
    seen.add(code);
    out.push({
      area: { ...area, bqCode: code, bqmc: area.bqmc?.trim() ? area.bqmc.trim() : area.bqmc },
      count: byName.get((area.bqmc ?? '').trim()) ?? 0,
    });
  }
  return out;
}

/** dot-1934: bang quan he khu-theo-khoa map relations nguyen van
 * nen dong trung/dem trang thanh dong trung gia, ma trang hien o
 * trong (?? chi bat null) va dem dong gom ca dong gia. Trim ma
 * khoa/khu + ten hai dau, bo dong thieu ma khoa hoac ma khu
 * (quan he can ca hai dau, nhu dropdown/widget bo ma trang),
 * dedupe theo cap ma da trim giu dong dau, ten trang -> null de
 * hien —, khong gop hoa/thuong ma khoa/khu. */
export function dedupeWardDeptRelations(relations: WardDeptRelation[]): WardDeptRelation[] {
  const seen = new Set<string>();
  const out: WardDeptRelation[] = [];
  for (const r of relations) {
    const ks = (r.ks ?? '').trim();
    const bq = (r.bq ?? '').trim();
    if (!ks || !bq) continue;
    const key = `${ks}\u0000${bq}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      ...r,
      ks,
      ksmc: r.ksmc?.trim() ? r.ksmc.trim() : null,
      bq,
      bqmc: r.bqmc?.trim() ? r.bqmc.trim() : null,
    });
  }
  return out;
}

/** BN nội trú của 1 khu (theo tên khu); `areaCode=null` = tất cả các khu. */
export function patientsInArea(
  patients: InHosPatientRow[],
  areas: PatiArea[],
  areaCode: string | null,
): InHosPatientRow[] {
  if (areaCode === null) return patients;
  // dot-1924: ma khu dem trang hai phia; ma trang khong phai "tat ca khu".
  const want = areaCode.trim();
  if (!want) return [];
  const area = areas.find((a) => (a.bqCode ?? '').trim() === want);
  if (!area) return [];
  const name = (area.bqmc ?? '').trim();
  return patients.filter((p) => (p.bqmc ?? '').trim() === name);
}

/** Ô giường ĐANG CÓ BN của 1 khu (xếp theo số giường); `areaCode=null` = tất cả các khu. */
export function bedCellsForArea(
  patients: InHosPatientRow[],
  areas: PatiArea[],
  areaCode: string | null,
): BedCell[] {
  return patientsInArea(patients, areas, areaCode)
    .filter((p) => (p.cw ?? '').trim() !== '' && (p.zyh ?? '').trim() !== '')
    .map((p) => ({
      // dot-1962: zyh/xm/bqmc dem-trang: key/selectedZyh lech
      // ma BN da trim, ten trang dem hien o trong thay vi —.
      zyh: (p.zyh ?? '').trim(),
      cw: (p.cw ?? '').trim(),
      xm: p.xm?.trim() ? p.xm.trim() : null,
      bqmc: p.bqmc?.trim() ? p.bqmc.trim() : null,
      status: 'occupied' as const,
    }))
    .sort((a, b) => a.cw.localeCompare(b.cw, 'vi', { numeric: true }));
}
