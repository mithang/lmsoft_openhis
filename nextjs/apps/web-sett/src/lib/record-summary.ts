/**
 * Tóm tắt hồ sơ hành chính một trang — tính năng #35 (Sett dot-29, nghiên
 * cứu 2026-12-12 §#35, pattern MyChart Health Summary S21/S22).
 *
 * Ghép sẵn các khối ĐÃ CÓ thành một trang duy nhất để in/mang đi tái khám:
 * (1) thông tin định danh BN (từ #2), (2) 4 lần khám ngoại trú gần nhất
 * (#6), (3) đợt nằm viện gần nhất (#7: ngày vào/ra, số ngày nằm, khu/giường),
 * (4) số tiền khám đã trả (ghf/zlf). Không thêm dữ liệu mới — chỉ là cách
 * trình bày ghép của các trang đã có.
 *
 * Dữ liệu: CHỈ dùng đúng các BFF đã wire cho #2/#6/#7; KHÔNG endpoint mới,
 * KHÔNG endpoint ghi. Logic thuần, dễ unit test; không gọi BFF/Sett.API ở đây.
 * - Định danh: dòng đầu của reg-record (xm/kh/mzh/blh) — cùng nguồn #2.
 * - Lần khám: mergeVisitTimeline (lib/visit-timeline.ts) rồi lấy 4 mới nhất.
 * - Đợt nằm viện: mergeInHosSummary (lib/in-hos-summary.ts) — đợt duy nhất
 *   demo trả về (zyh 01000); khi có nhiều đợt thì lấy đợt có ryrq mới nhất.
 * - Nợ nội trú / xét nghiệm trong đợt: đếm dòng thật (demo 0 dòng -> rỗng thật).
 *
 * GIỚI HẠN THẬT (ghi rõ trên giao diện, xem RECORD_SUMMARY_LIMIT):
 * đây là tóm tắt HÀNH CHÍNH + VIỆN PHÍ — KHÔNG có chẩn đoán, dị ứng, tiêm
 * chủng, thuốc đang dùng vì không có endpoint nào trả các dữ liệu đó;
 * không phải bản sao hồ sơ chính thức có đóng dấu (như #18).
 */

import { dedupeRows, type Row } from './patient-lookup';
import {
  mergeInHosSummary,
  type InHosSummaryEntry,
} from './in-hos-summary';
import {
  mergeVisitTimeline,
  parseVisitDate,
  visitTotalFee,
  type VisitTimelineEntry,
} from './visit-timeline';

/** Số lần khám ngoại trú gần nhất hiển thị trong tóm tắt một trang. */
export const RECORD_SUMMARY_RECENT_VISITS = 4;

/** Giới hạn thật bắt buộc: hiện trên giao diện + trên bản in (footer). */
export const RECORD_SUMMARY_LIMIT =
  'Đây là tóm tắt hành chính + viện phí, không phải tóm tắt y khoa — không có chẩn đoán, dị ứng, tiêm chủng hay thuốc đang dùng (không có điểm cuối API nào trả các dữ liệu đó).';

/** Thông tin định danh bệnh nhân lấy từ hồ sơ đăng ký (#2). */
export interface RecordSummaryIdentity {
  /** Họ tên: xm (reg-record) hoặc brxm (registration). */
  name: string | null;
  kh: string | null;
  mzh: string | null;
  blh: string | null;
}

/** Toàn bộ dữ liệu trang tóm tắt một trang sau khi gộp. */
export interface RecordSummary {
  identity: RecordSummaryIdentity | null;
  /** 4 lần khám ngoại trú gần nhất (mới nhất lên đầu), có thể ít hơn 4. */
  recentVisits: VisitTimelineEntry[];
  /** Tổng số lần khám ngoại trú tìm thấy (kể cả ngoài 4 lần hiển thị). */
  totalVisitCount: number;
  /** Đợt nằm viện gần nhất (null khi không có đợt nào). */
  inHos: InHosSummaryEntry | null;
  /** Tổng phí khám đã trả của 4 lần khám hiển thị (ghf + zlf), null khi chưa có phí. */
  recentVisitsTotalFee: number | null;
  /** Tổng phí khám đã trả của TẤT CẢ lần khám tìm thấy (ghf + zlf). */
  allVisitsTotalFee: number | null;
  /** Số dòng hóa đơn nội trú chưa thanh toán thật (demo 0 dòng). */
  unpaidBillCount: number;
  /** Số dòng báo cáo xét nghiệm trong đợt thật (demo 0 dòng). */
  lisReportCount: number;
  /** Có ít nhất một khối có dữ liệu thật để in hay không. */
  hasData: boolean;
}

function asString(v: unknown): string | null {
  if (typeof v === 'string' && v.trim()) return v.trim();
  // dot-1575: số không hữu hạn không phải mã/tên thật ("Infinity"/"NaN").
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return null;
}

/** Lấy giá trị field không phân biệt hoa/thường (Sett.API trả key lẫn lộn). */
function field(row: Row, name: string): unknown {
  if (typeof row !== 'object' || row === null || Array.isArray(row)) return undefined;
  const k = Object.keys(row).find((x) => x.toLowerCase() === name.toLowerCase());
  return k ? row[k] : undefined;
}

/**
 * Định danh BN từ các dòng hồ sơ đăng ký + đăng ký chờ khám (nguồn #2):
 * lấy dòng đầu tiên có tên thật; kh/mzh/blh lấy từ dòng đó, thiếu thì bù
 * từ dòng khác có cùng bệnh nhân. Không có dòng nào -> null.
 */
export function identityFromRows(regRecords: Row[], registrations: Row[]): RecordSummaryIdentity | null {
  const rows = [...dedupeRows(regRecords), ...dedupeRows(registrations)];
  if (rows.length === 0) return null;
  let name: string | null = null;
  let kh: string | null = null;
  let mzh: string | null = null;
  let blh: string | null = null;
  for (const row of rows) {
    name = name ?? asString(field(row, 'xm')) ?? asString(field(row, 'brxm'));
    kh = kh ?? asString(field(row, 'kh'));
    mzh = mzh ?? asString(field(row, 'mzh'));
    blh = blh ?? asString(field(row, 'blh'));
    if (name && kh && mzh && blh) break;
  }
  if (!name && !kh && !mzh && !blh) return null;
  return { name, kh, mzh, blh };
}

/** Tổng ghf+zlf của một danh sách lần khám; null khi không lần nào có phí. */
export function sumVisitFees(entries: VisitTimelineEntry[]): number | null {
  let total = 0;
  let any = false;
  for (const e of Array.isArray(entries) ? entries : []) {
    const t = visitTotalFee(e);
    if (t !== null) {
      total += t;
      any = true;
    }
  }
  return any ? total : null;
}

/**
 * Gộp toàn bộ nguồn đã wire (#2/#6/#7) thành tóm tắt một trang.
 * - visits: gộp reg-record + registration theo khóa mzh (mới nhất lên đầu),
 *   hiển thị tối đa RECORD_SUMMARY_RECENT_VISITS lần gần nhất.
 * - inHos: đợt nằm viện duy nhất demo trả về; nhiều đợt thì lấy ryrq mới nhất.
 */
export function buildRecordSummary(args: {
  regRecords: Row[];
  registrations: Row[];
  inHosPatients: Row[];
  unpaidBills: Row[];
  lisReports: Row[];
}): RecordSummary {
  args = (args ?? {}) as typeof args;
  const visits = mergeVisitTimeline(args.regRecords, args.registrations);
  const recentVisits = visits.slice(0, RECORD_SUMMARY_RECENT_VISITS);
  // mergeInHosSummary lấy dòng đầu sau dedupe; khi nhiều đợt, chọn đợt có
  // ngày nhập viện (ryrq) mới nhất để "đợt nằm viện gần nhất" đúng nghĩa.
  const inHosRows = dedupeRows(args.inHosPatients);
  let inHos: InHosSummaryEntry | null = null;
  if (inHosRows.length > 0) {
    const sorted = [...inHosRows].sort((a, b) => {
      const da = parseVisitDate(asString(field(a, 'ryrq')));
      const db = parseVisitDate(asString(field(b, 'ryrq')));
      if (da === null && db === null) return 0;
      if (da === null) return 1;
      if (db === null) return -1;
      return db - da;
    });
    inHos = mergeInHosSummary(sorted);
  }
  const identity = identityFromRows(args.regRecords, args.registrations);
  return {
    identity,
    recentVisits,
    totalVisitCount: visits.length,
    inHos,
    recentVisitsTotalFee: sumVisitFees(recentVisits),
    allVisitsTotalFee: sumVisitFees(visits),
    unpaidBillCount: dedupeRows(args.unpaidBills).length,
    lisReportCount: dedupeRows(args.lisReports).length,
    hasData: identity !== null || visits.length > 0 || inHos !== null,
  };
}
