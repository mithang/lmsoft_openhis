/**
 * Format ngày/tiền/số đúng vi-VN — BẮT BUỘC dùng qua module này, không tự
 * format bằng toString()/toLocaleString() không tham số.
 *
 * Bài học xương máu (culture fix D-CULTURE-FIX-001): form POST decimal '37.5'
 * thành 375 khi sai culture. Ở tầng hiển thị, Intl.NumberFormat('vi-VN') là
 * chốt chặn: 37.5 -> "37,5"; 1234567.89 -> "1.234.567,89".
 */
export const LOCALE = 'vi-VN' as const;
export const TIME_ZONE = 'Asia/Ho_Chi_Minh' as const;

const numberFmt = new Intl.NumberFormat(LOCALE);
const numberFmt2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const currencyFmt = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'VND' });
const currencyFmtNoSymbol = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
const dateFmt = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
const timeFmt = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hour12: false });

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return numberFmt.format(value);
}

export function formatNumber2(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return numberFmt2.format(value);
}

/** Tiền VND: 1234567 -> "1.234.567 ₫". */
export function formatCurrencyVND(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return currencyFmt.format(value);
}

export function formatCurrencyVNDNoSymbol(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return currencyFmtNoSymbol.format(value);
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  return dateFmt.format(d);
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  return dateTimeFmt.format(d);
}

export function formatTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  return timeFmt.format(d);
}

/**
 * Parse số người dùng nhập theo vi-VN ("37,5" -> 37.5; "1.234.567,89" -> 1234567.89).
 * Dùng khi nhận input tiền/số từ form — không dùng Number("37,5") (ra NaN).
 */
export function parseViNumber(input: string): number | null {
  const s = input.trim().replace(/\s/g, '');
  if (!s) return null;
  const normalized = s.replace(/\./g, '').replace(',', '.');
  const n = Number(normalized);
  return Number.isNaN(n) ? null : n;
}

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?)?(Z|[+-]\d{2}:?\d{2})?$/;
// Neo từ theo ranh giới camelCase (dot-1306, rà soát W114): key được chèn '_'
// tại ranh giới camelCase rồi mới thường hóa (xem formatCellValue), nên các từ
// Anh/Việt neo (^|_)từ(_|$) không còn khớp chuỗi con — 'tien' trong
// patientName/inpatient, 'fee' trong feedback, 'count' trong account/county
// (dot-1300 vá account trần, nay neo account$ để accountAmount vẫn là tiền).
// Hậu tố pinyin giữ nguyên; klsj/qxclsj (lsj = thời gian, không phải giá lẻ)
// là ngoại lệ đích danh trong CODE — CODE chạy trước nên thắng 'lsj' của
// MONEY, không cần lookbehind. 'so_luong' giữ lớp số lượng cho key camelCase
// soLuong (chuẩn hóa thành so_luong, không còn khớp 'soluong' trần).
// dot-1337 (W225 P2): je(_?str)?$/sl(_?str)?$ phủ pinyin viết liền
// (bcje/pdsl, ZFJE) + họ *Str (slStr); giữ zje|kcsl|kysl|djsl cho key chứa
// ở giữa, CODE vẫn chạy trước nên klsj/ypCodeStr giữ nguyên văn.
const CODE_KEY_RE = /(id$|code(s|\d+|str)?$|(^|_)code_|account$|dm$|bh$|hm$|nm$|zyh|mzh|fph|^ph$|phone$|(^|_)tel(_|$)|cccd|cmnd|(^|_)year(_|$)|^nam$|^klsj$|^qxclsj$)/;
const MONEY_KEY_RE = /((^|_)(tien|gia|phi|amount|money|price|cost|fee|total)(_|$)|zje|ghf|zlf|lsj|pfj|cbj|^dj$|je(_?str)?$)/;
const QTY_KEY_RE = /((^|_)(quantity|qty|count|soluong|so_luong)(_|$)|kcsl|kysl|djsl|sl(_?str)?$)/;
const STATUS_LABELS: Record<string, Record<string, string>> = {
  zt: { '1': 'Đang dùng', '0': 'Ngừng dùng' },
  ghzt: { '0': 'Chưa thu phí', '2': 'Đã hủy' },
};

/**
 * Định dạng một ô dữ liệu bảng (dot-189): ngày ISO -> dd/MM/yyyy [HH:mm:ss],
 * tiền/số lượng (theo khóa cột) -> phân cách vi-VN, mã/ID giữ nguyên,
 * boolean Có/Không, trạng thái zt/ghzt kèm nhãn đã biết chắc.
 * Chỉ dùng cho hiển thị — không dùng cho payload/id gửi API.
 */
export function formatCellValue(value: unknown, key?: string): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Có' : 'Không';
  if (typeof value === 'object') return JSON.stringify(value);
  // Chèn '_' tại ranh giới camelCase trước khi thường hóa để regex neo từ
  // (dot-1306): tongTien -> tong_tien (tiền), patientName -> patient_name
  // (không khớp 'tien'). zt/ghzt không có camelCase nên STATUS_LABELS không đổi.
  const k = (key ?? '')
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
    .toLowerCase();
  const s = String(value);
  const status = STATUS_LABELS[k]?.[s];
  if (status) return `${s} — ${status}`;
  const m = s.match(ISO_RE);
  if (m) {
    const [, y, mo, d, hh, mm, ss, frac, tz] = m;
    if (tz) {
      const dt = new Date(s);
      if (!Number.isNaN(dt.getTime())) {
        const parts = Object.fromEntries(
          new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
            .formatToParts(dt).map((p) => [p.type, p.value]),
        );
        return `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}:${parts.second}`;
      }
    }
    if (!hh || (hh === '00' && mm === '00' && (!ss || ss === '00') && (!frac || /^0+$/.test(frac)))) return `${d}/${mo}/${y}`;
    return `${d}/${mo}/${y} ${hh}:${mm}:${ss ?? '00'}`;
  }
  if (CODE_KEY_RE.test(k)) return s;
  const isMoneyOrQty = MONEY_KEY_RE.test(k) || QTY_KEY_RE.test(k);
  if (typeof value === 'number') {
    if (isMoneyOrQty || Math.abs(value) >= 10000 || !Number.isInteger(value)) return formatNumber(value);
    return s;
  }
  if (isMoneyOrQty && /^-?\d+(\.\d+)?$/.test(s)) return formatNumber(Number(s));
  return s;
}

/** Bỏ dấu tiếng Việt + thường hóa để tìm kiếm không dấu (dot-191). */
export function foldSearchText(v: string): string {
  return v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}
