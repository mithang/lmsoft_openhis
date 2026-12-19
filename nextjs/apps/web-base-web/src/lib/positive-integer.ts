/**
 * dot-1745: số nguyên dương đúng regex submitForm gốc SysMedicineAdd:
 * `var reg = /^[1-9]\d*$/;` kiểm zycls/mzcls/bzs (hệ số chuyển đổi
 * nội trú/ngoại trú/kho thuốc) trước formValid — sai thì modalMsg
 * "Hệ số … phải lớn hơn 0 số nguyên!", xóa giá trị ô đó và dừng lưu.
 * FE trước đây chỉ khai number step=1 + required nên 0, 01, 1.5,
 * 1e3 gõ tay vẫn qua validate số không âm và gửi decimal xuống
 * entity (zycls/mzcls decimal?, bzs decimal) — hệ số 0/thập phân
 * làm sai quy đổi liều/kho. Nay khai `positiveInteger: '<message gốc>'`
 * trên đúng 3 field đó; client kiểm trước vòng validate required
 * như gốc kiểm trước formValid, sai thì xóa ô + báo đúng message gốc.
 * Không grandfather bản ghi cũ: gốc cũng chặn lưu tới khi sửa đúng.
 * Thuần, để test khóa.
 */
const POSITIVE_INTEGER_RE = /^[1-9]\d*$/;

/** dot-1745: nguyên văn regex gốc — "1"/"10" qua; "0"/"01"/"1.5"/
 * "-1"/"+1"/"1e3"/rỗng/khoảng trắng đều bị chặn như `reg.test` gốc
 * (client trim trước khi gọi như mọi field number FE). */
export function isPositiveInteger(value: string): boolean {
  return POSITIVE_INTEGER_RE.test(value);
}
