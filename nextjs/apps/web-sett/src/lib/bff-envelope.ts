/**
 * Envelope BFF web-sett (dot-1602, residual dot-1590): component nhận JSON
 * cast thẳng nên `error`/`note` runtime lạ (object/array/bool/số/toàn
 * khoảng trắng) lọt vào state `string | null` rồi crash React khi render
 * hoặc hiện panel lỗi trống/chữ giả. Chỉ chuỗi có nội dung mới là
 * error/note thật; còn lại dùng fallback của caller / null. Chỉ hiển thị,
 * không đổi payload/endpoint.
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
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : fallback;
}
