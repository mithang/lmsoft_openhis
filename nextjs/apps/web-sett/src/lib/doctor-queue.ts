import type { QueueRow } from './queue-board';

/**
 * #47 Lọc bảng hàng đợi theo bác sĩ (dot-42, nối tiếp dropdown khoa dot-28).
 * Dữ liệu THẬT từ cùng BFF /api/sett/registration đã wire cho #3
 * (Sett.API 7002 OutPatientRegistrationQuery); không endpoint mới, không mock,
 * không hardcode bệnh nhân. Chỉ liệt kê bác sĩ ĐANG CÓ CA CHỜ — bác sĩ không
 * có ca chờ thì không xuất hiện (không có danh bạ bác sĩ đầy đủ: Y003 chỉ trả
 * 2 tài khoản admin, #17 vẫn loại). Lọc client-side theo `ysxm` (tên bác sĩ
 * trong dòng hàng đợi); proc có tham số lọc `ysgh` nhưng lọc client-side là
 * đủ vì danh sách chờ đã tải về đầy đủ (tối đa 50 dòng/trang).
 */

/** Bác sĩ chưa phân trong dữ liệu (ysxm null/rỗng) -> mục riêng, không bịa tên. */
export const UNASSIGNED_DOCTOR_LABEL = 'Chưa phân bác sĩ';

/** Nhãn bác sĩ hiển thị trong dropdown + trên dòng (ysxm thô, hoặc "Chưa phân bác sĩ"). */
export function doctorLabel(ysxm: string | null | undefined): string {
  const s = typeof ysxm === 'string' ? ysxm.trim() : ''; // dot-1575: runtime lạ không crash
  return s === '' ? UNASSIGNED_DOCTOR_LABEL : s;
}

/** Các bác sĩ đang có ca chờ (distinct theo nhãn, xếp theo tên vi-VN).
 * "Chưa phân bác sĩ" xếp theo đúng thứ tự localeCompare như các tên khác. */
function validRows<T>(rows: T[]): T[] {
  return Array.isArray(rows)
    ? rows.filter((r) => typeof r === 'object' && r !== null && !Array.isArray(r))
    : [];
}

export function distinctDoctors(rows: QueueRow[]): string[] {
  const set = new Set<string>();
  for (const r of validRows(rows)) set.add(doctorLabel(r.ysxm));
  return [...set].sort((a, b) => a.localeCompare(b, 'vi-VN'));
}

/** Lọc client-side các dòng hàng đợi theo đúng 1 bác sĩ (so khớp nhãn
 * doctorLabel của ysxm, không phân biệt hoa thường, bỏ khoảng trắng thừa).
 * Bác sĩ rỗng ("Tất cả bác sĩ") -> trả nguyên danh sách. */
export function filterQueueRowsByDoctor<T extends QueueRow>(rows: T[], doctor: string): T[] {
  const list = validRows(rows);
  const want = typeof doctor === 'string' ? doctor.trim().toLowerCase() : '';
  if (want === '') return list;
  return list.filter((r) => doctorLabel(r.ysxm).toLowerCase() === want);
}
