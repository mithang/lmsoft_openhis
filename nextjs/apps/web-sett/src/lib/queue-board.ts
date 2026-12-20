import { parseSettDateTimeMs } from './money';

/**
 * Bảng hàng đợi khám ngoại trú — helper thuần (dễ unit test).
 * Dữ liệu THẬT từ Sett.API OutPatientRegistrationQuery qua BFF đã có
 * /api/sett/registration; field thật: mzh, blh, brxm, ksmc, ysxm, ghsj,
 * mjzbz, mjzbzValue, brxzmc, zjh, queno. Không mock, không hardcode bệnh nhân.
 */

export interface QueueRow {
  mzh?: string | null;
  blh?: string | null;
  brxm?: string | null;
  ksmc?: string | null;
  ysxm?: string | null;
  ghsj?: string | null;
  mjzbz?: string | null;
  mjzbzValue?: string | null;
  brxzmc?: string | null;
  zjh?: string | null;
  queno?: number | null;
  /** Mã pinyin/tên viết tắt của bệnh nhân (vd "AB" cho "A Binh") — proc
   * OutPatientRegistrationQuery LIKE theo py, Sett.API trả về trong dòng. */
  py?: string | null;
}

export interface QueueGroup {
  dept: string;
  rows: QueueRow[];
}

/** Khoa chưa có tên trong dữ liệu -> nhóm riêng, không bịa tên khoa. */
export function deptLabel(ksmc: string | null | undefined): string {
  const s = typeof ksmc === 'string' ? ksmc.trim() : ''; // dot-1575: runtime lạ không crash
  return s === '' ? 'Chưa phân khoa' : s;
}

/** Nhóm theo khoa (ksmc); khoa xếp theo tên (vi-VN), dòng trong khoa xếp theo
 * comparator (mặc định queno tăng dần, null cuối — hành vi cũ). */
function validRows<T>(rows: T[]): T[] {
  return Array.isArray(rows)
    ? rows.filter((r) => typeof r === 'object' && r !== null && !Array.isArray(r))
    : [];
}

export function groupQueueByDept(
  rows: QueueRow[],
  compare: (a: QueueRow, b: QueueRow) => number = compareQueueByQueno,
): QueueGroup[] {
  const map = new Map<string, QueueRow[]>();
  const cmp = typeof compare === 'function' ? compare : compareQueueByQueno;
  for (const r of validRows(rows)) {
    const dept = deptLabel(r.ksmc);
    const list = map.get(dept);
    if (list) list.push(r);
    else map.set(dept, [r]);
  }
  const groups: QueueGroup[] = [...map.entries()].map(([dept, list]) => ({
    dept,
    rows: [...list].sort(cmp),
  }));
  groups.sort((a, b) => a.dept.localeCompare(b.dept, 'vi-VN'));
  return groups;
}

/** Chế độ sắp xếp bảng hàng đợi #56 (dot-51): 'queno' = mặc định theo số thứ
 * tự; 'ghsj' = chờ lâu nhất trước (theo thời gian đăng ký tăng dần). */
export type QueueSortMode = 'queno' | 'ghsj';

/** So sánh theo số thứ tự tăng dần (null xuống cuối) — thứ tự mặc định cũ. */
export function compareQueueByQueno(a: QueueRow, b: QueueRow): number {
  // dot-1575: queno NaN làm hiệu NaN (sort không ổn định); queno không
  // hữu hạn xếp cuối như null, 0 thật vẫn đầu.
  const qa = typeof a?.queno === 'number' && Number.isFinite(a.queno) ? a.queno : Number.POSITIVE_INFINITY;
  const qb = typeof b?.queno === 'number' && Number.isFinite(b.queno) ? b.queno : Number.POSITIVE_INFINITY;
  return qa === qb ? 0 : qa - qb;
}

/** Parse ghsj thành timestamp; null/rỗng/không parse được -> null (xếp cuối
 * khi sắp theo ghsj). Dạng thật: "2024-10-12 17:08:11" hoặc "2024-10-12". */
function ghsjTime(ghsj: string | null | undefined): number | null {
  // dot-1664: naive = +07:00 như mọi parser Sett (trước parse theo múi
  // giờ máy nên trộn chuỗi Z/naive lệch thứ tự) + ngày không tồn tại
  // không lăn tháng thành ca chờ giả.
  return parseSettDateTimeMs(ghsj);
}

/** So sánh theo thời gian đăng ký tăng dần (ca đăng ký sớm nhất lên đầu);
 * null/không parse được xuống cuối; hòa ghsj thì queno nhỏ trước (null cuối).
 * Chỉ cần thứ tự tương đối của ghsj nên vẫn đúng dù dữ liệu demo từ 2024. */
export function compareQueueByGhsj(a: QueueRow, b: QueueRow): number {
  const ta = ghsjTime(a?.ghsj);
  const tb = ghsjTime(b?.ghsj);
  if (ta === null && tb === null) return compareQueueByQueno(a, b);
  if (ta === null) return 1;
  if (tb === null) return -1;
  if (ta !== tb) return ta - tb;
  return compareQueueByQueno(a, b);
}

/** Sắp xếp hàng đợi theo chế độ — KHÔNG mutate mảng gốc (trả mảng mới).
 * 'queno' giữ thứ tự cũ; 'ghsj' đưa ca đăng ký sớm nhất lên đầu. */
export function sortQueueRows<T extends QueueRow>(rows: T[], mode: QueueSortMode): T[] {
  const compare = mode === 'ghsj' ? compareQueueByGhsj : compareQueueByQueno;
  return validRows(rows).sort(compare);
}

/** Lọc nhanh theo tên bệnh nhân / mã khám (mzh) / số bệnh án (blh) / mã pinyin
 * (py, vd "AB" cho "A Binh"), không phân biệt hoa thường. Khớp py ở client
 * là bắt buộc: BFF đã trả dòng khớp py từ proc, nhưng lọc cũ chỉ xét
 * brxm/mzh/blh nên "AB" bị loại khỏi danh sách đang hiển thị. */
export function filterQueueRows<T extends QueueRow>(rows: T[], keyword: string): T[] {
  const list = validRows(rows);
  const q = typeof keyword === 'string' ? keyword.trim().toLowerCase() : '';
  if (q === '') return list;
  return list.filter(
    (r) =>
      [r.brxm, r.mzh, r.blh, r.py].some(
        (v) =>
          (typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))) &&
          String(v).toLowerCase().includes(q),
      ),
  );
}

/** Khóa định danh 1 dòng để trạng thái "đã gọi" cục bộ (không ghi DB). */
export function queueRowKey(r: QueueRow): string {
  // dot-1590: mzh/brxm object thành khóa "[object Object]" trùng nhau,
  // queno Infinity/NaN thành khóa giả cho trạng thái đã gọi.
  const text = (v: unknown): string =>
    typeof v === 'string' && v.trim() !== '' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
  const mzh = text(r?.mzh);
  if (mzh !== '') return mzh;
  const queno = typeof r?.queno === 'number' && Number.isFinite(r.queno) ? String(r.queno) : '';
  // dot-1839: queno reset theo khoa — fallback ten|queno trung giua 2 khoa
  // (cung ten + cung so) lam goi 1 ca danh dau "Da goi" ca khoa kia + recent
  // calls gop 1 dong. Kem khoa/bac si/gio dang ky/blh de phan biet; mzh that
  // o tren giu nguyen khoa cu.
  return `${text(r?.brxm)}|${queno}|${text(r?.ksmc)}|${text(r?.ysxm)}|${text(r?.ghsj)}|${text(r?.blh)}`;
}
