/**
 * dot-2058: identity (port dot-2054 base-web)/mã/nhãn từ dữ liệu gốc — chỉ chuỗi (trim) và
 * số hữu hạn; bool/object/mảng/số không hữu hạn -> '' như thiếu dữ
 * liệu (mẫu dot-2053 Base HOSP identityText). Trước đây String(...)
 * biến object thành '[object Object]', mảng ['1'] thành mã '1',
 * bool thành 'true'/'Có', Infinity thành mã chọn/gửi được
 * (editingId/keyValue xóa/param rowAction/mã chi tiết/option).
 * Bool hợp lệ duy nhất còn giữ là field khai nhãn true/false
 * (Locked/AllowEdit) + checkbox form, xử lý riêng tại chỗ.
 */
export function identityText(v: unknown): string {
  if (typeof v === 'string') {
    // dot-2067: chuỗi 'Infinity'/'NaN' dạng chữ cũng là rác như số
    // không hữu hạn (CIS/SSO dot-2064 đã chặn, base còn lọt làm mã
    // chọn/gửi được qua identityText dùng một mình).
    const s = v.trim();
    return /^[+-]?(Infinity|NaN)$/.test(s) ? '' : s;
  }
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
}

/** dot-2054: chuỗi số không hữu hạn dạng chữ ('Infinity'/'NaN')
 * cũng là rác hiển thị như số Infinity/NaN thật. */
export function isNonFiniteText(s: string): boolean {
  return /^[+-]?(Infinity|NaN)$/.test(s.trim());
}

/** dot-2054: message lỗi từ BFF chỉ nhận chuỗi thật — error
 * object/mảng/bool trước đây thành '[object Object]' hoặc crash
 * render React; chuỗi trắng lùi fallback tiếng Việt tại chỗ. */
export function errorText(v: unknown, fallback: string): string {
  return typeof v === 'string' && v.trim() ? v.trim() : fallback;
}
