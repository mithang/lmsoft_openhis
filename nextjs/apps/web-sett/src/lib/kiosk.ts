/**
 * Logic thuần cho chế độ kiosk tự phục vụ #22 (Sett dot-31, nghiên cứu
 * 2026-12-12 §3 #22 — pattern TSB Healthcare / Medbot Docs / POSAIO /
 * FPT eHospital: kiosk quét mã → tra cứu, khóa điều hướng, in phiếu 1 mã/BN).
 *
 * Kiosk chạy dưới 1 phiên nhân viên đăng nhập từ đầu ca (requireOperator
 * như #2/#3) — bản công khai không cần đăng nhập nhân viên cần quyết riêng
 * về xác thực khách, chưa có quyết nên không làm ở đây.
 *
 * GIỚI HẠN THẬT: kiosk CHỈ tra cứu + in phiếu số chờ. KHÔNG tự đăng ký khám
 * mới, KHÔNG đổi trạng thái check-in — đăng ký mới là ghi, `sett-register`
 * BLOCKED-NO-API, cần quyết mở khóa ghi #1. Tự reset + che tên là logic
 * client-side, cần kiểm thử trên máy kiosk thật.
 *
 * File này KHÔNG chứa dữ liệu bệnh nhân/doanh nghiệp thật, không gọi API.
 * Logic thuần để unit test được (vitest, môi trường node, không có window).
 */

import type { QueueRow } from './queue-board';

/** Thời gian không chạm mặc định trước khi kiosk tự reset về màn hình chào (giây). */
export const KIOSK_IDLE_SECONDS_DEFAULT = 60;

/** Giới hạn cho phép của ?idle= (giây) — ngoài khoảng thì về mặc định 60. */
export const KIOSK_IDLE_SECONDS_MIN = 10;
export const KIOSK_IDLE_SECONDS_MAX = 300;

/**
 * Parse ?idle= thành số giây: số nguyên trong [10, 300] thì nhận, còn lại
 * (thiếu, không phải số, ngoài khoảng) → 60 mặc định. E2E dùng ?idle=10
 * (giá trị nhỏ nhất hợp lệ) để test reset mà không phải chờ 60 giây.
 */
export function parseIdleSeconds(raw: string | null | undefined): number {
  // dot-1590: runtime không phải chuỗi crash .trim; parseInt nhận
  // "60abc"->60/"10.9"->10 là giây giả từ query hỏng -> mặc định.
  if (typeof raw !== 'string' || !/^-?\d+$/.test(raw.trim())) return KIOSK_IDLE_SECONDS_DEFAULT;
  const n = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(n)) return KIOSK_IDLE_SECONDS_DEFAULT;
  if (n < KIOSK_IDLE_SECONDS_MIN || n > KIOSK_IDLE_SECONDS_MAX) return KIOSK_IDLE_SECONDS_DEFAULT;
  return n;
}

/**
 * Che tên bệnh nhân trên màn hình công khai: giữ chữ cái đầu mỗi từ, che
 * phần còn lại bằng `***` cố định (không lộ độ dài tên thật), giữ nguyên từ
 * cuối (tên gọi).
 * Vd: "Nguyễn Văn An" → "N*** V*** An"; "A Binh" → "A Binh" (từ "A" chỉ có
 * 1 chữ cái nên không có gì để che, từ cuối "Binh" giữ nguyên); 1 từ duy
 * nhất là tên gọi nên giữ nguyên; rỗng/null → "—".
 */
export function maskPatientName(name: string | null | undefined): string {
  if (typeof name !== 'string') return '—'; // dot-1590: object/số crash .trim/che giả
  const words = name.trim().split(/\s+/).filter((w) => w !== '');
  if (words.length === 0) return '—';
  if (words.length === 1) return words[0] as string;
  return words
    .map((w, i) => {
      if (i === words.length - 1) return w;
      const chars = [...w];
      // Từ 1 chữ cái không có phần còn lại để che → giữ nguyên.
      if (chars.length <= 1) return w;
      return chars[0] + '***';
    })
    .join(' ');
}

/** Quy tắc che tên — hiện rõ trên trang kiosk để bệnh nhân biết màn hình đã che gì. */
export const MASK_RULE_NOTE =
  'Tên bệnh nhân đã che: chỉ hiện chữ cái đầu mỗi từ, giữ nguyên tên gọi — ví dụ Nguyễn Văn An hiện thành N*** V*** An.';

/**
 * Che một phần mã tra cứu trên phiếu in: giữ 2 ký tự đầu + 1 ký tự cuối,
 * che giữa bằng `*` ("10000" → "10**0"). Mã ngắn (≤3 ký tự) giữ ký tự đầu,
 * che phần còn lại. Rỗng → "—".
 */
export function maskLookupCode(code: string | null | undefined): string {
  const raw = typeof code === 'string' ? code : typeof code === 'number' && Number.isFinite(code) ? String(code) : '';
  const c = raw.trim();
  if (c === '') return '—';
  // dot-1664: cắt theo code point, không tách surrogate pair.
  const chars = [...c];
  if (chars.length <= 3) return chars[0] + '*'.repeat(chars.length - 1);
  return chars.slice(0, 2).join('') + '*'.repeat(chars.length - 3) + chars[chars.length - 1];
}

/** Đầu vào phiếu số chờ — đúng dữ liệu đã hiển thị, KHÔNG gọi thêm API. */
export interface QueueTicketInput {
  queno?: number | null;
  ksmc?: string | null;
  ysxm?: string | null;
  ghsj?: string | null;
  /** Mã tra cứu người dùng đã nhập/quét (kh/mzh) — in dạng đã che một phần. */
  code?: string | null;
}

/** Phiếu số chờ đã dựng sẵn để in (mã đã che một phần, tên không in). */
export interface QueueTicket {
  queno: number | null;
  ksmc: string | null;
  ysxm: string | null;
  ghsj: string | null;
  maskedCode: string;
}

/**
 * Dựng phiếu số chờ từ 1 dòng đăng ký đang hiển thị (tra cứu #2 hoặc hàng
 * đợi #3): chỉ queno + khoa + bác sĩ + giờ đăng ký + mã tra cứu đã che một
 * phần. Tên bệnh nhân KHÔNG in lên phiếu (phiếu công khai, tránh lộ tên).
 */
export function buildQueueTicket(input: QueueTicketInput): QueueTicket {
  // dot-1590: phiếu in render thẳng ksmc/ysxm — object crash, toàn
  // khoảng trắng ô trống, queno Infinity/bool là số chờ giả.
  // dot-1930: caller truyen thang r.ksmc/r.ysxm/r.ghsj dong tho
  // (KioskLookup/QueueBoard, khong lop trim upstream) nen phieu dung
  // san giu dem quanh CHAR, lech deptLabel/formatTextValue da trim
  // dot-1909/1915 o cung dong hien thi (ban in qua formatTextValue
  // chi che dem, object phieu van dem) -> trim hai dau tai goc,
  // khoang trang giua giu, blank/object/so huu han nhu cu.
  const text = (v: unknown): string | null =>
    typeof v === 'string' && v.trim() !== '' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : null;
  const src = (input ?? {}) as QueueTicketInput;
  return {
    queno: typeof src.queno === 'number' && Number.isFinite(src.queno) ? src.queno : null,
    ksmc: text(src.ksmc),
    ysxm: text(src.ysxm),
    ghsj: text(src.ghsj),
    maskedCode: maskLookupCode(src.code),
  };
}

/** Lấy dữ liệu phiếu từ 1 dòng hàng đợi (QueueRow) + mã tra cứu đã nhập. */
export function ticketFromQueueRow(row: QueueRow, code: string | null | undefined): QueueTicket {
  return buildQueueTicket({
    queno: row.queno,
    ksmc: row.ksmc,
    ysxm: row.ysxm,
    ghsj: row.ghsj,
    code,
  });
}

/**
 * Chuẩn hóa mã vừa quét: cắt khoảng trắng 2 đầu + bỏ ký tự điều khiển ở cuối
 * mã (máy quét mã vạch dạng keyboard-wedge thường thêm CR/LF sau mã; trình
 * duyệt cũng có thể giữ ký tự điều khiển trong chuỗi quét). Không bỏ ký tự
 * giữa mã — mã quét nguyên vẹn mới tra cứu đúng.
 */
export function normalizeScannedCode(raw: string): string {
  if (typeof raw !== 'string') {
    return typeof raw === 'number' && Number.isFinite(raw) ? String(raw) : '';
  }
  // Bỏ ký tự điều khiển ở cuối mã (CR/LF máy quét keyboard-wedge thường thêm
  // sau mã) bằng vòng lặp charCode — không dùng regex chứa ký tự điều khiển
  // (eslint no-control-regex). trim() cuối dọn khoảng trắng 2 đầu.
  let end = raw.length;
  while (end > 0) {
    const c = raw.charCodeAt(end - 1);
    if (c <= 0x1f || c === 0x7f) end -= 1;
    else break;
  }
  return raw.slice(0, end).trim();
}

/** Banner giới hạn thật — hiện trên MỌI trang kiosk (amber) + footer bản in. */
export const KIOSK_LIMITS: string[] = [
  'Kiosk này CHỈ tra cứu + in phiếu số chờ. KHÔNG tự đăng ký khám mới, KHÔNG đổi trạng thái tiếp đón — đăng ký mới là ghi, cần quyết mở khóa ghi.',
  'Quét mã bằng máy ảnh cần quyền máy ảnh và ánh sáng tốt.',
  'Mã thẻ mẫu chỉ có 1 bệnh nhân (kh 10000).',
];

/** Ghi chú phiên nhân viên — kiosk chạy dưới 1 phiên đăng nhập từ đầu ca. */
export const KIOSK_OPERATOR_NOTE =
  'Kiosk chạy dưới phiên nhân viên đã đăng nhập từ đầu ca — bản công khai không cần đăng nhập nhân viên cần quyết riêng về xác thực khách (chưa có quyết).';
