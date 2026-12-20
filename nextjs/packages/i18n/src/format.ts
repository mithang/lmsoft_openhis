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
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return numberFmt.format(value);
}

export function formatNumber2(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return numberFmt2.format(value);
}

/** Tiền VND: 1234567 -> "1.234.567 ₫". */
export function formatCurrencyVND(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return currencyFmt.format(value);
}

export function formatCurrencyVNDNoSymbol(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return currencyFmtNoSymbol.format(value);
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  return dateFmt.format(d);
}

/**
 * Ngày ISO `yyyy-MM-dd` theo Asia/Ho_Chi_Minh (dot-1242, lỗi dot-1234 R2) —
 * dùng cho input type=date / tham số ngày gửi API. KHÔNG dùng
 * `toISOString().slice(0, 10)`: đó là ngày UTC, sai ngày hôm qua trong
 * 00:00–06:59 ICT. Không truyền value = hôm nay (ICT).
 */
export function formatDateISO(value: Date = new Date()): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric' })
      .formatToParts(value).map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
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
 * Parse số người dùng nhập theo vi-VN ("37,5" -> 37.5; "15.000" -> 15000;
 * "1.234.567,89" -> 1234567.89; "37.5" kiểu nhập sai culture -> 37.5,
 * KHÔNG thành 375 — dot-1243, cùng ngữ nghĩa parseDecimalVi của web-sett).
 * Dùng khi nhận input tiền/số từ form — không dùng Number("37,5") (ra NaN),
 * không xóa mọi dấu '.' vô điều kiện ("37.5" sẽ thành 375).
 * Rỗng/không đúng định dạng -> null.
 */
export function parseViNumber(input: string): number | null {
  const s = input.trim().replace(/\s/g, '');
  if (!s) return null;
  if (/^-?\d+,\d+$/.test(s)) return Number(s.replace(',', '.'));
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) return Number(s.replace(/\./g, '').replace(',', '.'));
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  return null;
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
  // dot-1364: isSynch tính trong SQL gốc (SysChargeItemDmnService:44, cùng
  // công thức SysMedicine/CommonLibrary) — '2' khi ybdm IS NULL (chưa có mã
  // BHYT, formatter .NET gốc trả '' không nút upload), '1' khi có ybdm và
  // LastYBUploadTime >= LastModifyTime (đã tải BHYT, nút upload disabled),
  // còn lại '0' (có mã BHYT nhưng chưa tải hoặc sửa sau lần tải — nút active).
  issynch: { '2': 'Chưa có mã BHYT', '1': 'Đã đồng bộ', '0': 'Chưa đồng bộ' },
};

/**
 * Định dạng một ô dữ liệu bảng (dot-189): ngày ISO -> dd/MM/yyyy [HH:mm:ss],
 * tiền/số lượng (theo khóa cột) -> phân cách vi-VN, mã/ID giữ nguyên,
 * boolean Có/Không, trạng thái zt/ghzt/isSynch kèm nhãn đã biết chắc.
 * Chỉ dùng cho hiển thị — không dùng cho payload/id gửi API.
 *
 * dot-2057 (verify53): thống nhất quy ước '—' như base-web dot-2054 —
 * object/mảng không còn hiện JSON thô ('{"a":1}'/'["1"]' lộ key kỹ thuật,
 * mảng ['1'] trông như mã '1'), chuỗi toàn khoảng trắng và số/chuỗi
 * không hữu hạn (Infinity/NaN) coi như thiếu dữ liệu. Bool ở cột mã/
 * tiền/số lượng/trạng thái mã hóa (zt/ghzt/isSynch) là sai kiểu chắc
 * chắn nên '—', không thành Có/Không dưới nhãn không khớp; bool ở cột
 * cờ thật (Gender/IsOpenToOrg/không khóa) giữ Có/Không như cũ. Cột
 * mảng/object thật muốn hiện số mục phải khai format riêng tại caller
 * (mẫu catalog-cell-text count/keys base-web), không suy từ JSON thô.
 */
export function formatCellValue(value: unknown, key?: string): string {
  if (value === null || value === undefined) return '—';
  // Chèn '_' tại ranh giới camelCase trước khi thường hóa để regex neo từ
  // (dot-1306): tongTien -> tong_tien (tiền), patientName -> patient_name
  // (không khớp 'tien'). zt/ghzt không có camelCase nên STATUS_LABELS không đổi.
  const k = (key ?? '')
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
    .toLowerCase();
  // isSynch tách camelCase thành is_synch (dot-1994) nên alias đích danh
  // về issynch; không bỏ mọi '_' để tránh rò nhãn sang khóa khác.
  const statusLabels = STATUS_LABELS[k] ?? (k === 'is_synch' ? STATUS_LABELS.issynch : undefined);
  if (typeof value === 'boolean') {
    if (statusLabels || CODE_KEY_RE.test(k) || MONEY_KEY_RE.test(k) || QTY_KEY_RE.test(k)) return '—';
    return value ? 'Có' : 'Không';
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? '—' : formatCellValue(value.toISOString(), key);
  }
  if (typeof value === 'object' || typeof value === 'function' || typeof value === 'symbol') return '—';
  if (typeof value === 'number' && !Number.isFinite(value)) return '—';
  const s = String(value);
  const t = s.trim();
  if (t === '' || /^[+-]?(Infinity|NaN)$/.test(t)) return '—';
  const status = statusLabels?.[t];
  if (status) return `${t} — ${status}`;
  const m = t.match(ISO_RE);
  if (m) {
    const [, y, mo, d, hh, mm, ss, frac, tz] = m;
    if (tz) {
      const dt = new Date(t);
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
  if (isMoneyOrQty && /^-?\d+(\.\d+)?$/.test(t)) return formatNumber(Number(t));
  return s;
}

/** Bỏ dấu tiếng Việt + thường hóa để tìm kiếm không dấu (dot-191). */
export function foldSearchText(v: string): string {
  return v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}
