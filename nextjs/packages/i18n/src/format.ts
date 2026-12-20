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
const CODE_KEY_RE = /(^id$|id$|code|dm$|bh$|hm$|nm$|zyh|mzh|fph|^ph$|phone|tel|cccd|cmnd|year|^nam$)/i;
const MONEY_KEY_RE = /(tien|gia|phi|amount|money|price|cost|fee|total|zje|ghf|zlf|lsj|pfj|cbj|^dj$|^je$|_je$)/i;
const QTY_KEY_RE = /(quantity|qty|count|soluong|kcsl|kysl|djsl|^sl$|_sl$)/i;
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
 */
export function formatCellValue(value: unknown, key?: string): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Có' : 'Không';
  if (typeof value === 'object') return JSON.stringify(value);
  const k = (key ?? '').toLowerCase();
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
