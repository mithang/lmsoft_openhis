/**
 * Bảng tin ca trực / bàn giao ca — tính năng #74 (nghiên cứu đợt 6 §3
 * #74; dot-74). Logic thuần, dễ unit test; không gọi BFF/Sett.API ở đây.
 *
 * Nguồn dữ liệu DUY NHẤT (đều là BFF ĐÃ WIRE, tái dùng nguyên, không
 * endpoint mới):
 * - Lịch trực hôm nay: GET /api/sett/booking-schedule?ksrq=<hôm nay>&
 *   jsrq=<hôm nay> (BookingESB Y009 optype=1, Sett.API 7002, chỉ đọc).
 *   Probe dot-74: hôm nay 2026-12-13, 7 ngày tới, khoảng 2024, không lọc
 *   ngày — đều 40004, 0 dòng. DB mz_ghpb_schedule còn 206 dòng zt=1 toàn
 *   2024-10-12 → 2024-11-21, nhưng code gốc hard-filter
 *   `OutDate >= DateTime.Now` nên API không bao giờ trả dòng 2024.
 * - Bệnh nhân nội trú: GET /api/sett/in-hos-patients (không tham số,
 *   InHosPatientQuery). Probe dot-74: đúng 1 BN (zyh 01000, đã ra viện
 *   cyrq 2024-10-24); DB zy_brjbxx zt=1: còn đang nằm (cyrq NULL) = 0.
 *   QUAN TRỌNG: API KHÔNG lọc trạng thái ra viện — trang tự tách "đang
 *   nằm" (cyrq rỗng) vs "đã ra viện" (cyrq có giá trị) theo cyrq, KHÔNG
 *   theo zybz (zybz=3 chỉ là mã đã probe, không phải định nghĩa tách ở
 *   đây — xem in-hos-list.ts cho chiều lọc theo zybz của #49).
 * - Thông báo hệ thống: DỪNG (quyết dot-64 giữ nguyên) — Msg_NoticeQueue
 *   demo 0 dòng (probe dot-74: NoticeQuery + GetNoticeInfo đều 40004),
 *   KHÔNG tạo BFF/route cho thông báo; mục này chỉ hiện trạng thái rỗng
 *   thật + link sang /thong-bao (trang tĩnh #32, tin mẫu — không phải dữ
 *   liệu thật).
 *
 * Trang chỉ đọc (I-PASS): KHÔNG ô nhập text bàn giao, KHÔNG nút ghi/
 * nhắn tin, KHÔNG AI tóm tắt — phần đó là ghi, chờ quyết #1 mở khóa ghi
 * riêng (xem blocked 'sett-handover-write').
 */

import { dedupeRows, type Row } from './patient-lookup';
import { toDischargeEntry, type DischargeEntry } from './discharge-list';

/**
 * Tách danh sách nội trú thành "đang nằm" / "đã ra viện" theo ngày ra viện
 * (cyrq): cyrq rỗng/null = đang nằm; cyrq có giá trị = đã ra viện. Thứ tự
 * giữ nguyên thứ tự Sett.API trả về.
 */
export function partitionInHosByDischarge(rows: Row[]): {
  inHos: DischargeEntry[];
  discharged: DischargeEntry[];
} {
  const entries = dedupeRows(rows).map(toDischargeEntry);
  return {
    inHos: entries.filter((e) => !e.cyrq),
    discharged: entries.filter((e) => !!e.cyrq),
  };
}

/**
 * Ngày hôm nay (yyyy-MM-dd) theo giờ Việt Nam (Asia/Ho_Chi_Minh) — KHÔNG
 * dùng todayStr() của booking-esb ở đây: máy chủ VM chạy múi giờ UTC nên
 * todayStr() trả ngày UTC (vd 23:30 UTC ngày 12 = 06:30 giờ VN ngày 13,
 * sai 1 ngày). Dùng Intl với timeZone cố định để luôn đúng ngày VN.
 */
export function todayStrVn(d = new Date()): string {
  const safe = d instanceof Date && Number.isFinite(d.getTime()) ? d : new Date();
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(safe);
}
