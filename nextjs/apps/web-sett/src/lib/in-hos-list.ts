/**
 * Danh sách bệnh nhân nội trú — tính năng #49 (nghiên cứu đợt 6 §3 #49;
 * RESEARCH-FEATURES-6-2026-12-12.md §3 #49). Logic thuần, dễ unit test;
 * không gọi BFF/Sett.API ở đây.
 *
 * Nguồn dữ liệu DUY NHẤT: BFF đã wire GET /api/sett/in-hos-patients (không
 * tham số -> toàn bộ danh sách nội trú qua Sett.API 7002
 * POST api/PatientAnon/InHosPatientQuery, không cần JWT). Lọc trạng thái
 * client-side SAU khi lấy danh sách — probe live đợt 6: paradata rỗng trả
 * code 10000, đúng 1 dòng (zyh 01000, zybz "3" đã xuất viện, cyrq
 * 2024-10-24, ryrq 2024-10-16, zyts 8, bqmc "Khu 1 Khoa Noi", cw "01").
 * Không endpoint mới, không endpoint ghi, không sửa BFF. Nối tiếp #45
 * (cùng dữ liệu, khác chiều lọc): #45 chỉ giữ zybz=3, #49 giữ tất cả +
 * lọc theo trạng thái.
 *
 * GIỚI HẠN THẬT (ghi rõ trên trang): demo chỉ 1 BN nội trú nên danh sách
 * demo chỉ có 1 dòng — và dòng đó đã xuất viện, nên lọc "Đang nằm" sẽ
 * rỗng thật trên demo (ghi rõ để không bị hiểu là lỗi); không có lọc ngày
 * — đây là snapshot "trong dữ liệu", không phải "đang nằm hôm nay". Chỉ mã zybz "3" đã được probe live xác nhận là đã xuất viện;
 * mã khác giữ mã thô, không đoán nghĩa — lọc "Đang nằm" theo đúng định
 * nghĩa của nghiên cứu đợt 6: zybz=3 đã ra, còn lại đang nằm.
 */

import { dedupeRows, type Row } from './patient-lookup';
import {
  dischargeSummaryUrl,
  formatDischargeDate,
  hasDischargeSummaryKey,
  isDischarged,
  toDischargeEntry,
  type DischargeEntry,
} from './discharge-list';

export {
  dischargeSummaryUrl,
  formatDischargeDate,
  hasDischargeSummaryKey,
  isDischarged,
  toDischargeEntry,
};
export type { DischargeEntry };

/** Một dòng trong danh sách nội trú = cùng shape với mục ra viện #45. */
export type InHosEntry = DischargeEntry;

/** Trạng thái lọc của danh sách nội trú: tất cả / đang nằm / đã xuất viện. */
export type InHosFilter = 'all' | 'in' | 'discharged';

/** Nhãn nút lọc trạng thái (dùng cho cả UI lẫn test). */
export const IN_HOS_FILTER_LABELS: Record<InHosFilter, string> = {
  all: 'Tất cả',
  in: 'Đang nằm',
  discharged: 'Đã xuất viện',
};

/**
 * Trạng thái nội trú của 1 dòng: 'discharged' khi zybz=3 (chuỗi hoặc số,
 * đã probe live), còn lại là 'in' — theo đúng định nghĩa của nghiên cứu
 * đợt 6 (#49).
 */
export function inHosStatus(row: Row): 'in' | 'discharged' {
  return isDischarged(row) ? 'discharged' : 'in';
}

/**
 * Lọc danh sách nội trú theo trạng thái (khử trùng theo mẫu dot-11). Thứ
 * tự giữ nguyên thứ tự Sett.API trả về.
 */
export function filterInHosByStatus(rows: Row[], status: InHosFilter): Row[] {
  const unique = dedupeRows(rows);
  if (status === 'all') return unique;
  if (status === 'discharged') return unique.filter(isDischarged);
  return unique.filter((r) => !isDischarged(r));
}

/**
 * Nhãn trạng thái hiển thị cho 1 mục nội trú. Đã xuất viện thì ghi rõ
 * "(mã 3)" như #45; đang nằm thì ghi rõ mã zybz thô (không đoán nghĩa
 * mã khác) — vd "Đang nằm (mã zybz: 1)".
 */
export function inHosStatusText(entry: InHosEntry): string {
  const zybz = typeof entry?.zybz === 'string' && entry.zybz.trim() !== '' ? entry.zybz.trim() : null;
  if (zybz === '3') return 'Đã xuất viện (mã 3)';
  if (zybz) return `Đang nằm (mã ${zybz})`;
  return 'Đang nằm';
}

/** Link sang tóm tắt đợt nằm viện #7 cho 1 mục nội trú (deep-link `?zyh=`). */
export function inHosSummaryUrl(entry: InHosEntry): string {
  return dischargeSummaryUrl(entry);
}
