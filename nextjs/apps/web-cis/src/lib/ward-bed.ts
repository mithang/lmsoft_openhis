import { z } from 'zod';
import { parseDecimalNumber, searchText } from './text-normalize';

/**
 * Khu bệnh / quan hệ khoa–khu CHỈ-ĐỌC — dot-117 (#130, CIS), lấp stub
 * `/quan-ly-giuong`. Mẫu HOSP `ward-bed.ts` (dot-71/78) rút gọn: chỉ 2
 * endpoint BaseAPI bằng app-token His.NextJS → HIS.BaseAPI qua helper
 * `fetchCatalog` sẵn có của CIS (dot-112) ở BFF route, KHÔNG xin token riêng.
 * File này client-safe (chỉ schema + hàm thuần) để WardBedClient import được.
 *
 * Probe thật 2026-12-14 (hidden_files/dot-117-probe/probe.json):
 * - `POST api/organize/GetsysPatiAreaList` → code 10000, 3 khu
 *   (00000012 Khu 1 Khoa Noi, 00000014 Khu 1 Khoa Ngoai,
 *   00000015 Khu 1 Khoa Y hoc co truyen), field bqId/bqCode/bqmc/
 *   organizeId/py/zt.
 * - `POST api/organize/GetsysWardDeptRelation` → code 10000, 4 quan hệ
 *   khoa–khu, field ks/ksmc/kspy/bq/bqmc/bqpy (kspy/bqpy null thật).
 *   Endpoint chỉ nhận OrganizeId, KHÔNG lọc theo DeptId (lệch vendor
 *   đã xác nhận ở dot-78) — BFF lọc phía client khi cần.
 *
 * GIỚI HẠN THẬT: 2 endpoint này KHÔNG trả tổng số giường, giường
 * trống/đã dùng hay trạng thái giường — trang KHÔNG suy diễn các số
 * đó. Chuyển/thêm/sửa giường + mức phí giường là thao tác ghi, chờ
 * quyết mở khóa ghi (#1); cột BedNo còn thiếu cũng là quyết chờ user.
 */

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
// dot-1652: bqCode/ks/bq số, bqId chuỗi số từng vỡ parse cả danh
// sách khu/quan hệ; ép về đúng kiểu so khớp/hiển thị.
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
const optNum = z
  .unknown()
  .optional()
  .transform((v) => {
    // dot-1756: '+5'/'.5'/'5.' là số thật như normalizeNumericCode
    // dot-1743; boolean/object/mảng thành null thay vì ném vỡ.
    return parseDecimalNumber(v);
  });

/** 1 khu bệnh — GetsysPatiAreaList, 3 dòng probe dot-117. */
export const PatiAreaSchema = z
  .object({
    bqId: optNum,
    bqCode: optStr,
    bqmc: optStr,
    organizeId: optStr,
    py: optStr,
    zt: looseStr,
  })
  .passthrough();
export type PatiArea = z.infer<typeof PatiAreaSchema>;

/** 1 quan hệ khoa–khu — GetsysWardDeptRelation, 4 dòng probe dot-117. */
export const WardDeptRelationSchema = z
  .object({
    ks: optStr,
    ksmc: optStr,
    kspy: optStr,
    bq: optStr,
    bqmc: optStr,
    bqpy: optStr,
  })
  .passthrough();
export type WardDeptRelation = z.infer<typeof WardDeptRelationSchema>;


// ---------------------------------------------------------------------------
// Hàm thuần (unit-test được): nhóm khoa theo khu, lọc theo khu/từ khóa.
// ---------------------------------------------------------------------------

export interface AreaWithDepts {
  area: PatiArea;
  relations: WardDeptRelation[];
}

/** Mã khu chuẩn hoá so khớp/selector: cột char đệm khoảng trắng không thành khu lạ. */
export function areaCodeValue(v: unknown): string {
  return typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
    ? String(v).trim()
    : '';
}

/** Nhãn option khu bệnh: tên trống/khoảng trắng lùi mã, mã trống chỉ hiện tên, cả hai trống '—'. */
export function areaOptionLabel(area: Partial<PatiArea>): string {
  const name = areaCodeValue(area.bqmc);
  const code = areaCodeValue(area.bqCode);
  if (name && code) return `${name} (${code})`;
  return name || code || '—';
}

/** Option dropdown khu bệnh (dot-1958): mã đệm ' K1 '/'K1' từng
 * thành 2 option cùng value (chọn không phân biệt được, nhãn có thể
 * khác nhau) và nhiều khu không mã thành nhiều option '—' disabled
 * trùng nhau. Dedupe theo mã đã trim (khớp đúng filterRelationsByArea
 * so mã trim, không gộp hoa/thường vì lọc client phân biệt), giữ thứ
 * tự đầu; dòng trùng mã đến sau có tên thật nâng nhãn khi nhãn đầu
 * chỉ lùi mã/'—' như deptOptionsFromRows dot-1951. Thẻ khu/đếm khu
 * vẫn hiện mọi dòng gốc, chỉ dropdown dedupe. */
export function areaOptionsFromAreas(
  areas: Partial<PatiArea>[],
): { code: string; label: string; disabled: boolean }[] {
  const seen = new Map<string, { code: string; label: string; disabled: boolean }>();
  for (const area of areas) {
    const code = areaCodeValue(area.bqCode);
    const label = areaOptionLabel(area);
    const existing = seen.get(code);
    if (!existing) {
      seen.set(code, { code, label, disabled: code === '' });
    } else if (
      (existing.label === existing.code || existing.label === '—') &&
      label !== code &&
      label !== '—'
    ) {
      seen.set(code, { code, label, disabled: code === '' });
    }
  }
  return [...seen.values()];
}

/** Gắn quan hệ khoa–khu vào từng khu theo mã khu (`bq` = `bqCode`).
 * dot-1563: khu không mã (option selector đã disabled dot-1535) không
 * nhận quan hệ bq rỗng/chỉ-khoảng-trắng — '' === '' từng ghép khoa
 * không rõ khu vào mọi khu không mã và giấu khỏi orphan. */
export function groupRelationsByArea<
  A extends Partial<PatiArea>,
  R extends Partial<WardDeptRelation>,
>(areas: A[], relations: R[]): { area: A; relations: R[] }[] {
  return areas.map((area) => {
    const code = areaCodeValue(area.bqCode);
    return {
      area,
      relations: code
        ? relations.filter((r) => areaCodeValue(r.bq) === code)
        : [],
    };
  });
}

/** Quan hệ thuộc khu không có trong danh sách khu (dữ liệu lệch, hiện rõ).
 * dot-1563: bq rỗng/chỉ-khoảng-trắng luôn là orphan (không rõ khu),
 * kể cả khi danh sách có khu không mã. */
export function orphanRelations<R extends Partial<WardDeptRelation>>(
  areas: Partial<PatiArea>[],
  relations: R[],
): R[] {
  const codes = new Set(
    areas.map((a) => areaCodeValue(a.bqCode)).filter((c) => c !== ''),
  );
  return relations.filter((r) => {
    const code = areaCodeValue(r.bq);
    return code === '' || !codes.has(code);
  });
}

/** Lọc quan hệ theo mã khu; `areaCode=null` = tất cả các khu. */
export function filterRelationsByArea<R extends Partial<WardDeptRelation>>(
  relations: R[],
  areaCode: string | null,
): R[] {
  const code = areaCodeValue(areaCode);
  if (!code) return relations;
  return relations.filter((r) => areaCodeValue(r.bq) === code);
}

/** Lọc quan hệ theo từ khóa trên mã/tên khoa + mã/tên khu (contains). */
export function filterRelationsByKeyword<R extends Partial<WardDeptRelation>>(
  relations: R[],
  keyword: string,
): R[] {
  // dot-1607: gộp khoảng trắng liên tiếp hai phía như filterByKeyword.
  const kw = searchText(keyword);
  if (!kw) return relations;
  return relations.filter((r) =>
    [r.ks, r.ksmc, r.bq, r.bqmc].some((v) => searchText(v).includes(kw)),
  );
}
