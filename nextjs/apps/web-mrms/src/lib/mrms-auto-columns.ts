import { isSensitiveParityKey } from './mrms-parity-shape';

/**
 * dot-1295: cột tự động (auto-column) của lưới parity MRMS không hiển thị
 * khóa kỹ thuật trần "Id"/"id"/"ID"/"Id1"… — trước đây dot-279 chỉ đẩy
 * xuống cuối rồi slice(0, 8) nên lưới ≤8 cột vẫn hiện Id. Chỉ ẩn ở cột
 * tự động: cột tường minh (props.columns) giữ nguyên vì có nơi Id là mã
 * nghiệp vụ cần xem/copy (Mã hồ sơ, Mã bản ghi, Mã cây phí). Dữ liệu dòng
 * không đổi: Id vẫn còn trong panel chi tiết khi chọn dòng, filter/sort/
 * key của lưới không đụng tới.
 */

export function isTechnicalIdKey(key: string): boolean {
  return /^id\d*$/i.test(key);
}

/**
 * Khóa cột tự động được hiển thị, theo thứ tự: khóa nghiệp vụ trước,
 * khóa dạng *Id (FK có tên, nhãn tiếng Việt riêng) xuống cuối như dot-279.
 * Nếu dòng chỉ có khóa Id kỹ thuật thì giữ lại để lưới không trắng trơn.
 */
export function visibleAutoColumnKeys(keys: readonly string[]): string[] {
  // dot-1341: cột tự động cũng ẩn khóa nhạy cảm (OrganizeId/JKKH/PATID/
  // DH/địa chỉ/SFZH) — lưới ≤8 cột của BasyVO nếu không sẽ hiện JKKH/PATID.
  const visible = keys.filter((k) => !isTechnicalIdKey(k) && !isSensitiveParityKey(k));
  const pool = visible.length ? visible : keys.filter((k) => !isSensitiveParityKey(k));
  return pool.sort(
    (a, b) =>
      Number(isTechnicalIdKey(a) || /Id$/.test(a)) -
      Number(isTechnicalIdKey(b) || /Id$/.test(b)),
  );
}
