/**
 * Kiosk tự suy số khám (mzh) từ số thẻ (kh) — tính năng dot-33, quyết
 * user 2026-12-12 ~16:53 ICT.
 *
 * Tiền đề đã verify live (dot-31): OutPatientRegistrationQuery với q là số
 * thẻ (kh) KHÔNG khớp ca chờ — proc chỉ LIKE theo tên/mzh/py/blh nên
 * q=10000 trả 0 dòng dù ca chờ mzh 2410120860003 đúng là của kh 10000
 * (reg-record?kh=10000 trả 4 lần khám). Luồng suy ra, TÁI DÙNG BFF đã có,
 * không endpoint mới, không endpoint ghi:
 * - Pha 1 (đã chạy trong fan-out 13 lần gọi của #2): reg-record?kh=<mã>
 *   + reg-record?mzh=<mã> — lấy danh sách lần khám của mã.
 * - Pha 2 (chỉ khi registration rỗng mà reg-record có dòng): registration
 *   theo TỪNG mzh riêng (registrationCallsForMzhs, mẫu #6) — bổ sung
 *   khoa/bác sĩ/số thứ tự cho từng lần khám.
 * - Gộp 2 nguồn bằng mergeVisitTimeline (#6) rồi hiện danh sách lần khám
 *   (ngày/giờ, khoa, mzh) để bệnh nhân chọn; chọn xong hiện kết quả đăng
 *   ký của mzh đó. Không có lần khám nào → trống trung thực.
 *
 * Logic thuần, không gọi BFF/Sett.API ở đây — dễ unit test.
 */

import {
  distinctMzhs,
  mergeVisitTimeline,
  registrationCallsForMzhs,
} from './visit-timeline';
import type { Row } from './patient-lookup';

/** Một lần khám để bệnh nhân chọn trên màn hình kiosk (tên đã che lúc render). */
export interface KioskVisitChoice {
  mzh: string;
  /** Ngày/giờ đăng ký: ghrq (reg-record) ưu tiên, ghsj (registration) nếu không có. */
  visitDate: string | null;
  /** Khoa — null khi lần khám chưa có dòng registration (hiện "Chưa phân khoa"). */
  ksmc: string | null;
  name: string | null;
  /** Số thứ tự chờ — null khi lần khám hiện không có ca chờ (không bịa 0). */
  queno: number | null;
}

export { distinctMzhs, registrationCallsForMzhs };

/**
 * Dựng danh sách lần khám từ reg-record + registration (pha 2) — mới nhất
 * lên đầu (thứ tự của mergeVisitTimeline). Dòng reg-record không có mzh thì
 * bỏ (không có khóa để tra registration / để chọn).
 */
export function buildVisitChoices(regRecords: Row[], registrations: Row[]): KioskVisitChoice[] {
  return mergeVisitTimeline(regRecords, registrations)
    .filter((e) => e.mzh !== null)
    .map((e) => ({
      mzh: e.mzh as string,
      visitDate: e.visitDate,
      ksmc: e.ksmc,
      name: e.name,
      queno: e.queno,
    }));
}

/** Dòng registration của đúng 1 mzh (để hiện kết quả sau khi bệnh nhân chọn). */
export function registrationRowsForMzh(registrations: Row[], mzh: string): Row[] {
  const want = typeof mzh === 'string' ? mzh.trim() : '';
  if (!want) return [];
  return (Array.isArray(registrations) ? registrations : []).filter((r) => {
    if (typeof r !== 'object' || r === null || Array.isArray(r)) return false;
    const k = Object.keys(r).find((x) => x.toLowerCase() === 'mzh');
    const v = k ? r[k] : undefined;
    return typeof v === 'string' && v.trim() === want;
  });
}
