/**
 * Envelope BFF web-sett (dot-1602, residual dot-1590): component nhận JSON
 * cast thẳng nên `error`/`note` runtime lạ (object/array/bool/số/toàn
 * khoảng trắng) lọt vào state `string | null` rồi crash React khi render
 * hoặc hiện panel lỗi trống/chữ giả. Chỉ chuỗi có nội dung mới là
 * error/note thật; còn lại dùng fallback của caller / null. Chỉ hiển thị,
 * không đổi payload/endpoint.
 *
 * dot-1611 (residual dot-1602): cùng lớp ở auth/users/đổi mật khẩu/parity
 * + hosp-api — envelope null/mảng, data entry hỏng, msg/sub_msg không phải
 * chuỗi (`.trim()` crash sau khi ghi đã thành công -> báo lỗi giả, nguy cơ
 * gửi lại), khóa account/dept object thành URL `[object Object]`.
 *
 * dot-1621 (residual dot-1611): cùng lớp ở MỌI envelope client còn lại —
 * `res.json()` không catch + `!json.ok` crash khi body là JSON `null`/
 * không phải JSON (rơi vào catch "không kết nối" sai sự thật), và
 * `data: [null, ...]` lọt vào state render `row.field` crash panel.
 * Chuẩn: `.json().catch(() => null)` + `json?.ok`/`json?.error` +
 * bffObjectRows trước khi setRows; fetchJson helper normalize bffObject.
 */
export function bffErrorText(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() !== '' ? value : fallback;
}

export function bffNoteText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

/** Tổng/số trang từ envelope: chỉ số nguyên không âm mới thật (0 giữ);
 * Infinity/âm/lẻ/object -> fallback caller (thường là độ dài list thật). */
export function bffCount(value: unknown, fallback: number): number {
  // dot-2108: 1e21 là integer nhưng không biểu diễn chính xác được —
  // hiện thành tổng/trang giả (mẫu dot-2104..2107), lùi fallback thật.
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : fallback;
}

/** Envelope phải là object thường; null/mảng/số/chuỗi -> null (không crash `.ok`). */
export function bffObject(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/** Danh sách dòng từ envelope: không phải mảng -> []; entry null/số/chuỗi/
 * mảng bị bỏ, không đếm/render thành dòng giả (crash `row.field`). */
export function bffObjectRows<T extends object>(value: unknown): T[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (r): r is T => r !== null && typeof r === 'object' && !Array.isArray(r),
  );
}

/** Khóa/mã để ghép URL/nhãn: chuỗi có nội dung (trim) hoặc số hữu hạn;
 * object/array/bool/blank/Infinity -> null, không thành `[object Object]`. */
export function bffKeyText(value: unknown): string | null {
  if (typeof value === 'string') return value.trim() === '' ? null : value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return null;
}

/** msg + sub_msg envelope (parity/hosp): chỉ chuỗi có nội dung, trim;
 * sub khác msg thì giữ cả hai như dot-469, trùng thì một lần; hỏng -> null. */
export function bffMsgText(msg: unknown, subMsg?: unknown): string | null {
  const m = typeof msg === 'string' && msg.trim() !== '' ? msg.trim() : null;
  const sub = typeof subMsg === 'string' && subMsg.trim() !== '' ? subMsg.trim() : null;
  if (m && sub && sub !== m) return `${m} — ${sub}`;
  return m ?? sub;
}
