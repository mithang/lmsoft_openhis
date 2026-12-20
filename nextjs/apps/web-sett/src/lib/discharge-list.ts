/**
 * Danh sách ra viện — tính năng #45 (nghiên cứu đợt 5 §3 #45;
 * RESEARCH-FEATURES-5-2026-12-12.md §3 #45). Logic thuần, dễ unit test;
 * không gọi BFF/Sett.API ở đây.
 *
 * Nguồn dữ liệu DUY NHẤT: BFF đã wire GET /api/sett/in-hos-patients (không
 * tham số -> toàn bộ danh sách nội trú qua Sett.API 7002
 * POST api/PatientAnon/InHosPatientQuery, không cần JWT). Lọc `zybz=3`
 * client-side SAU khi lấy danh sách — probe live 2026-12-12 ~17:26 ICT:
 * paradata rỗng trả code 10000, đúng 1 dòng (zyh 01000, zybz "3" đã xuất
 * viện, cyrq 2024-10-24, ryrq 2024-10-16, zyts 8, bqmc "Khu 1 Khoa Noi",
 * cw "01"). Không endpoint mới, không endpoint ghi, không sửa BFF.
 *
 * GIỚI HẠN THẬT (ghi rõ trên trang): demo chỉ 1 BN nội trú nên danh sách
 * demo chỉ có 1 dòng; không có lọc ngày — đây là snapshot "đã xuất viện
 * trong dữ liệu", không phải "ra viện hôm nay"; khối công nợ ra viện vẫn
 * chờ dòng tiền thật như #4. Chỉ mã zybz "3" đã được probe live xác
 * nhận là đã xuất viện; mã khác giữ mã thô, không đoán nghĩa.
 */

import { dedupeRows, type Row } from './patient-lookup';
import { formatDateTimeVi, hasNonexistentIsoDate } from './money';

/** Mã trạng thái nội trú = đã xuất viện (đã probe live, zyh 01000). */
export const DISCHARGED_ZYBZ = '3';

/** Một dòng trong danh sách ra viện (sau khi lọc zybz=3). */
export interface DischargeEntry {
  zyh: string | null;
  xm: string | null;
  kh: string | null;
  /** Ngày nhập viện (ryrq) / ngày ra viện (cyrq), chuỗi naive Sett.API. */
  ryrq: string | null;
  cyrq: string | null;
  /** Số ngày nằm viện (zyts). */
  zyts: number | null;
  /** Khu (bqmc) / giường (cw) — mã thô, vd cw "01". */
  bqmc: string | null;
  cw: string | null;
  /** Trạng thái nội trú (zybz) — luôn "3" sau khi lọc. */
  zybz: string | null;
  /** Đối tượng (brxzmc), vd "Tu chi tra". */
  brxzmc: string | null;
  /** Tuổi (nl) — chuỗi thô Sett.API, vd "25岁". */
  nl: string | null;
}

/** Lấy giá trị field không phân biệt hoa/thường (Sett.API trả key lẫn lộn). */
function field(row: Row, name: string): unknown {
  if (typeof row !== 'object' || row === null || Array.isArray(row)) return undefined;
  const k = Object.keys(row).find((x) => x.toLowerCase() === name.toLowerCase());
  return k ? row[k] : undefined;
}

function asString(v: unknown): string | null {
  if (typeof v === 'string' && v.trim()) return v.trim();
  // dot-1575: số không hữu hạn không phải mã/tên thật ("Infinity"/"NaN").
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return null;
}

function asNumber(v: unknown): number | null {
  // dot-1575: Infinity lọt qua !isNaN thành queno/zyts/ghf/zlf/tổng phí
  // không hữu hạn ở entry; chỉ số hữu hạn, 0 thật giữ nguyên.
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

/** True khi dòng là BN đã xuất viện (zybz === "3", chuỗi hoặc số). */
export function isDischarged(row: Row): boolean {
  const v = field(row, 'zybz');
  // dot-1888: zybz " 3 " (CHAR dem khoang trang) truoc day bi loai khoi
  // danh sach ra vien/loc da xuat vien, trong khi toDischargeEntry
  // asString da trim thanh "3" va inHosStatusText/zybzLabel/
  // ops-dashboard isDischarged deu trim truoc khi so — cung mot dong
  // vua "dang nam" o loc vua "da xuat vien (ma 3)" o nhan.
  return (typeof v === 'string' && v.trim() === DISCHARGED_ZYBZ) || v === 3;
}

/**
 * Lọc danh sách nội trú chỉ giữ BN đã xuất viện (zybz=3), khử trùng theo
 * mẫu dot-11 (dedupeRows). Thứ tự giữ nguyên thứ tự Sett.API trả về.
 */
export function filterDischarged(rows: Row[]): Row[] {
  return dedupeRows(rows).filter(isDischarged);
}

/** Chuyển 1 dòng InHosPatientQuery thành 1 mục danh sách ra viện. */
export function toDischargeEntry(row: Row): DischargeEntry {
  return {
    zyh: asString(field(row, 'zyh')),
    xm: asString(field(row, 'xm')),
    kh: asString(field(row, 'kh')),
    ryrq: asString(field(row, 'ryrq')),
    cyrq: asString(field(row, 'cyrq')),
    zyts: asNumber(field(row, 'zyts')),
    bqmc: asString(field(row, 'bqmc')),
    cw: asString(field(row, 'cw')),
    zybz: asString(field(row, 'zybz')),
    brxzmc: asString(field(row, 'brxzmc')),
    nl: asString(field(row, 'nl')),
  };
}

/**
 * Ngày ra/vào viện -> "24/10/2024" (ngày) hoặc "16/10/2024 16:28:56"
 * (ngày + giờ). Sett.API trả ngày giờ địa phương KHÔNG kèm múi giờ; chuỗi
 * chỉ-ngày ("2024-10-24") KHÔNG được parse thành Date rồi cộng giờ (sẽ
 * sinh giờ 07:00 giả) — hiển thị đúng ngày, không thêm giờ.
 */
export function formatDischargeDate(value: string | null | undefined): string {
  if (typeof value !== 'string' || value.trim() === '') return '—'; // dot-1575: runtime lạ không crash .trim
  const s = value.trim();
  if (!s) return '—';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    if (hasNonexistentIsoDate(s)) return s; // dot-1664: 31/02 không thành ngày ra viện giả
    const [y, m, d] = s.split('-');
    return `${d}/${m}/${y}`;
  }
  return formatDateTimeVi(s);
}

/**
 * Link sang tóm tắt đợt nằm viện #7 cho 1 mục ra viện. Trang #7 hỗ trợ
 * deep-link `?zyh=` (tự điền + tự tra cứu khi mở trang, xem InHosSummary);
 * khi không có zyh thì dùng số thẻ kh qua `?code=`.
 */
function dischargeSummaryKey(
  entry: DischargeEntry,
): { param: 'zyh' | 'code'; value: string } | null {
  const zyh = typeof entry?.zyh === 'string' && entry.zyh.trim() !== '' ? entry.zyh.trim() : null;
  const kh = typeof entry?.kh === 'string' && entry.kh.trim() !== '' ? entry.kh.trim() : null;
  if (zyh) return { param: 'zyh', value: zyh };
  if (kh) return { param: 'code', value: kh };
  return null;
}

/**
 * dot-1832: dòng thiếu cả zyh lẫn kh (chỉ còn zybz/tên) trước đây vẫn
 * render tên thành link "Xem tóm tắt" sang trang tóm tắt KHÔNG kèm mã
 * bệnh nhân — link giả như nút sqdh dot-1810. Consumer chỉ render Link
 * khi có khóa thật, còn lại hiện tên thường.
 */
export function hasDischargeSummaryKey(entry: DischargeEntry): boolean {
  return dischargeSummaryKey(entry) !== null;
}

export function dischargeSummaryUrl(entry: DischargeEntry): string {
  const key = dischargeSummaryKey(entry);
  if (key) return `/tom-tat-nam-vien?${key.param}=${encodeURIComponent(key.value)}`;
  return '/tom-tat-nam-vien';
}
