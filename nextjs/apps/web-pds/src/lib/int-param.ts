/**
 * dot-2086 (partial-fix41): parse tham số nguyên từ query string — mẫu
 * intParamOf web-sett dot-1675 áp cho portal này. Number() trần nhận
 * "0x10"->16, "1e2"->100, "1.5"->1.5, "1e999"->Infinity thành trang/
 * kích thước/lọc giả (page=Infinity còn serialize JSON thành null).
 * Chỉ nguyên thập phân thuần (kể cả 0/âm/007) mới qua để caller tự
 * clamp/throw như cũ; còn lại về fallback, chuỗi quá safe-integer
 * cũng về fallback.
 */
export function intParamOf(raw: string | null | undefined, fallback: number): number {
  if (typeof raw !== 'string') return fallback;
  const s = raw.trim();
  if (!/^-?\d+$/.test(s)) return fallback;
  const n = Number(s);
  return Number.isSafeInteger(n) ? n : fallback;
}

/** Như intParamOf nhưng không hợp lệ -> undefined (tham số lọc tùy chọn). */
export function optionalIntParamOf(raw: string | null | undefined): number | undefined {
  const n = intParamOf(raw, NaN);
  return Number.isNaN(n) ? undefined : n;
}
