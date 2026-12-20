import type { InHosPatientRow } from './settapi';
import { stripCisSensitive } from './cis-sensitive';
import { normalizeNumericCode } from './text-normalize';

/**
 * Danh sách đi buồng nội trú (rounding list) — tính năng #121 (nghiên
 * cứu đợt 12 §3 #121). Logic thuần, dễ unit test; không gọi BFF/Sett.API
 * ở đây.
 *
 * Nguồn dữ liệu DUY NHẤT: BFF mới GET /api/cis/danh-sach-noi-tru =
 * Sett.API 7002 `InHosPatientQuery` không tham số (tokenless) + số y lệnh
 * dài hạn (`yzlx=cq`, BFF dot-101) đếm theo từng zyh. 1 dòng/BN nội trú.
 *
 * GIỚI HẠN THẬT (ghi rõ trên trang, không giấu):
 * - Demo chỉ 1 BN nội trú và ĐÃ RA VIỆN (zybz=3) — lọc "Đang nằm" rỗng
 *   thật trên demo, không bịa BN đang nằm.
 * - KHÔNG có sinh hiệu/lab/xét nghiệm trong danh sách — cột "việc cần
 *   làm" chỉ có số y lệnh dài hạn + link, không hiện sinh hiệu/lab giả.
 * - `cw` là mã khu/buồng thô từ Sett.API (vd "01"), KHÔNG phải số giường
 *   thật (vd 0537 từ E5 `InpatientBaseInfo` — xem tab Nội trú trang
 *   360°). Không tự suy số giường từ `cw`.
 * - Tên BN demo còn tiếng Trung (阿炳) — hiển thị thô như #49, không tự dịch.
 * - Chỉ đọc — không nút kê/sửa/dừng y lệnh, không nút xuất viện/chuyển
 *   khoa (chờ quyết #1). 15 action còn lại của InpatientListController
 *   gốc (phí, hoàn phí, trả thuốc, in ấn) vẫn chặn — trang này chỉ làm
 *   phần danh sách.
 */

/** 1 dòng trong danh sách đi buồng = dòng census + số y lệnh dài hạn. */
export interface RoundingRow {
  zyh: string | null;
  xm: string | null;
  xb: string | null;
  zybz: string | null;
  brxzmc: string | null;
  nl: string | null;
  cw: string | null;
  ryrq: string | null;
  cyrq: string | null;
  bqmc: string | null;
  zyts: number | null;
  /** Số y lệnh dài hạn đang có (yzlx=cq); null = BFF y-lệnh lỗi, chưa đếm được. */
  cqCount: number | null;
  [key: string]: unknown;
}

/** Chuyển 1 dòng census thành dòng rounding list (gắn số y lệnh đã đếm).
 * dot-1376: strip denylist + `kh` (số thẻ census không cột hiển thị nào ở
 * RoundingList dùng; passthrough Sett.API không lọt trường nhạy cảm). */
export function toRoundingRow(row: Partial<InHosPatientRow>, cqCount: number | null): RoundingRow {
  const { kh: _kh, ...rest } = row;
  void _kh;
  return { ...stripCisSensitive(rest), cqCount } as RoundingRow;
}

/** Trạng thái lọc của danh sách đi buồng: tất cả / đang nằm / đã ra viện. */
export type RoundingFilter = 'all' | 'in' | 'discharged';

/** Nhãn nút lọc trạng thái (dùng cho cả UI lẫn test). */
export const ROUNDING_FILTER_LABELS: Record<RoundingFilter, string> = {
  all: 'Tất cả',
  in: 'Đang nằm',
  discharged: 'Đã ra viện',
};

/**
 * Trạng thái nội trú của 1 dòng: 'discharged' khi zybz=3 (chuỗi — đã
 * probe live; chấp nhận cả số 3 phòng khi service trả số), còn lại là
 * 'in' — cùng định nghĩa với #49 (web-sett in-hos-list.ts).
 */
const codeText = (v: unknown): string =>
  typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
    ? String(v).trim()
    : '';

export function roundingStatus(row: { zybz?: unknown }): 'in' | 'discharged' {
  // dot-1535: trim như zybzLabel cùng field — ' 3 ' là đã ra viện, không phải đang nằm.
  // dot-1662: zybz boolean/object/NaN không phải mã trạng thái.
  // dot-1743: zybz '03'/'+3'/'3.0' là đã ra viện, không phải đang nằm.
  return normalizeNumericCode(row.zybz) === '3' ? 'discharged' : 'in';
}

/** Lọc danh sách đi buồng theo trạng thái + khu/buồng (bqmc, '' = tất cả). */
export function filterRoundingRows(
  rows: RoundingRow[],
  status: RoundingFilter,
  ward: string,
): RoundingRow[] {
  let out = rows;
  if (status === 'discharged') out = out.filter((r) => roundingStatus(r) === 'discharged');
  else if (status === 'in') out = out.filter((r) => roundingStatus(r) === 'in');
  // dot-1563: trim hai phía như selector khu bệnh dot-1535 — ' Khu 1 '
  // và 'Khu 1' là một khu, lọc theo dạng đã trim không loại dòng đệm;
  // ward chỉ-khoảng-trắng = tất cả (như filterRelationsByArea).
  const want = ward.trim();
  if (want) out = out.filter((r) => codeText(r.bqmc) === want);
  return out;
}

/** Danh sách khu/buồng (bqmc) distinct, đã sắp xếp — cho ô lọc theo khu.
 * dot-1563: trim trước dedupe, bỏ tên chỉ-khoảng-trắng (không option trắng). */
export function wardOptions(rows: RoundingRow[]): string[] {
  return [
    ...new Set(rows.map((r) => codeText(r.bqmc)).filter((w) => w !== '')),
  ].sort((a, b) => a.localeCompare(b, 'vi-VN'));
}

/**
 * Nhãn trạng thái hiển thị cho 1 dòng. Đã ra viện thì ghi rõ "(mã 3)";
 * đang nằm thì ghi rõ mã trạng thái thô (không đoán nghĩa mã khác).
 */
export function roundingStatusText(row: { zybz?: unknown }): string {
  const code = codeText(row.zybz);
  if (normalizeNumericCode(code) === '3') return 'Đã ra viện (mã 3)';
  if (code) return `Đang nằm (mã ${code})`;
  return 'Đang nằm';
}

/** Link sang trang Hồ sơ bệnh nhân 360° #116 (deep-link ?zyh=&xm=).
 * dot-1563: trim zyh/xm, chỉ-khoảng-trắng = thiếu (trang đích tự tra
 * theo giá trị đã trim nên param đệm/trắng chỉ làm link chết). */
export function patient360Url(row: { zyh?: unknown; xm?: unknown }): string {
  const qs = new URLSearchParams();
  const zyh = codeText(row.zyh);
  const xm = codeText(row.xm);
  if (zyh) qs.set('zyh', zyh);
  if (xm) qs.set('xm', xm);
  const q = qs.toString();
  return q ? `/ho-so-benh-nhan-360?${q}` : '/ho-so-benh-nhan-360';
}

/** Link sang trang Y lệnh nội trú của BN đó, tab Dài hạn (dot-101). */
export function doctorAdviceUrl(row: { zyh?: unknown }): string {
  const qs = new URLSearchParams();
  const zyh = codeText(row.zyh);
  if (zyh) qs.set('zyh', zyh);
  qs.set('yzlx', 'cq');
  return `/danh-sach-noi-tru/y-lenh?${qs.toString()}`;
}

/**
 * Ngày nhập viện dạng hiển thị VN (dd/mm/yyyy). Input gốc dạng
 * 'YYYY-MM-DD HH:mm:ss' (SQL convert 120); chuỗi khác giữ nguyên văn,
 * rỗng/null -> '—'. Không tự suy giờ/ngày khác.
 */
export function formatRoundingDate(value: unknown): string {
  const v = codeText(value);
  if (!v) return '—';
  // dot-1640: hậu tố rác/giờ không tồn tại ('2026-01-05abc',
  // '... 25:99') từng bị cắt thành ngày hợp lệ hiển thị.
  // dot-1743: tháng/ngày/giờ 1 chữ số và slash năm-tháng-ngày
  // ('2024-10-6'/'2024/10/16 08:30') cùng ngày thật từng giữ
  // nguyên văn thay dd/mm/yyyy như dạng chuẩn.
  const m =
    /^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?$/.exec(v);
  if (!m) return v;
  if (
    m[4] !== undefined &&
    (Number(m[4]) > 23 || Number(m[5]) > 59 || Number(m[6] ?? 0) > 59)
  ) {
    return v;
  }
  // dot-1631: '2026-02-30' từng hiện '30/02/2026' — ngày không tồn tại
  // giữ nguyên văn như chuỗi lạ, không bịa ngày hiển thị.
  const check = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (
    check.getUTCFullYear() !== Number(m[1]) ||
    check.getUTCMonth() !== Number(m[2]) - 1 ||
    check.getUTCDate() !== Number(m[3])
  ) {
    return v;
  }
  return `${m[3].padStart(2, '0')}/${m[2].padStart(2, '0')}/${m[1]}`;
}

/** Ghi chú giới hạn dữ liệu thật hiển thị dưới bảng (1 nguồn duy nhất cho component + test). */
export const ROUNDING_LIMITS: string[] = [
  'Trang chỉ đọc — không có nút kê / sửa / dừng y lệnh, không có nút xuất viện / chuyển khoa (chờ quyết).',
  'Mẫu chỉ có 1 bệnh nhân nội trú và đã ra viện — lọc "Đang nằm" rỗng thật trên mẫu, không phải lỗi; không bịa bệnh nhân đang nằm.',
  'Không có sinh hiệu / xét nghiệm trong danh sách — cột "việc cần làm" chỉ có số y lệnh dài hạn + liên kết, không hiện sinh hiệu/xét nghiệm giả.',
  'Cột "Giường" hiện đúng mã khu/buồng thô từ hệ thống viện phí — không phải số giường thật (vd 0537, xem mục Nội trú ở trang Hồ sơ 360°); không tự suy số giường từ mã đó.',
  'Tên bệnh nhân mẫu đã dịch thành A Binh và hiển thị thống nhất với Sett/PDS.',
  '15 thao tác còn lại của danh sách nội trú gốc (phí nội trú, hoàn phí, trả thuốc, in ấn…) vẫn chặn — trang này chỉ làm phần danh sách.',
];
