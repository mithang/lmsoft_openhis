/**
 * dot-2086 (partial-fix41): parse tham số nguyên từ query string — mẫu
 * intParamOf web-sett dot-1675 áp cho portal này. Number() trần nhận
 * "0x10"->16, "1e2"->100, "1.5"->1.5, "1e999"->Infinity thành trang/
 * kích thước/lọc giả (page=Infinity còn serialize JSON thành null).
 * Chỉ nguyên thập phân thuần (kể cả 0/âm/007) mới qua để caller tự
 * clamp/throw như cũ; còn lại về fallback, chuỗi quá safe-integer
 * cũng về fallback.
 *
 * Vòng 69 S4: "-0" cho -0 (lọc/trang -0 khác 0 thật khi so
 * Object.is), chuỗi số dài hàng nghìn ký tự vẫn parse nguyên
 * khối, và fallback do caller truyền sai (1.5/Infinity/vượt
 * safe-integer) được trả nguyên thành trang/kích thước giả —
 * Infinity còn serialize JSON thành null giả, đúng lỗi hàm
 * này sinh ra để chặn. Nay -0 chuẩn hóa thành 0, chuỗi dài
 * quá 32 ký tự về fallback, fallback không phải nguyên an
 * toàn ném TypeError; riêng NaN vẫn là sentinel hợp lệ của
 * caller (intParamOf(v, NaN) rồi schema/optional tự chốt).
 *
 * Vòng 71 S4: trim() còn gỡ đệm BOM/NBSP/khoảng trắng
 * Unicode nên tham số hỏng dạng "\u00a07" được nhận thành
 * trang 7 trong khi đệm zero-width bị loại — không nhất
 * quán. Nay chỉ đệm ASCII (space/tab/CR/LF) được gỡ như
 * query string thật; đệm Unicode về fallback, 0/âm thật giữ.
 */
export function intParamOf(raw: string | null | undefined, fallback: number): number {
  if (!Number.isNaN(fallback) && !Number.isSafeInteger(fallback)) {
    throw new TypeError('Giá trị dự phòng tham số nguyên phải là nguyên an toàn hoặc NaN');
  }
  const safeFallback = fallback === 0 ? 0 : fallback;
  if (typeof raw !== 'string') return safeFallback;
  const s = raw.replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, '');
  if (s.length > 32 || !/^-?\d+$/.test(s)) return safeFallback;
  const n = Number(s);
  if (!Number.isSafeInteger(n)) return safeFallback;
  return n === 0 ? 0 : n;
}

/** Như intParamOf nhưng không hợp lệ -> undefined (tham số lọc tùy chọn). */
export function optionalIntParamOf(raw: string | null | undefined): number | undefined {
  const n = intParamOf(raw, NaN);
  return Number.isNaN(n) ? undefined : n;
}
