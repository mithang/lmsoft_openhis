import { validatePersonalPasswordValue } from './personal-password';

/**
 * A346 đặt lại mật khẩu người khác — dot-2764 (review139,
 * decisions-vn-group34 mục 2): payload gốc RevisePassword.cshtml
 * đúng {userPassword, keyValue}. BFF ép fail-closed trước
 * upstream: chỉ hai trường đó (alias hoa-thường phải khớp giá
 * trị, field lạ/entity/logOnEntity chặn 400 — không đường vòng
 * ghi kèm), keyValue chuỗi không rỗng, mật khẩu tạm đủ phức tạp
 * như tự đổi (6-16, chữ+số, lib personal-password). Không
 * log/echo mật khẩu trong lỗi. Mật khẩu tạm do admin nhập/sinh
 * ngoài hệ thống hiển thị 1 lần — BFF không lưu plaintext.
 *
 * Residual buộc đổi mật khẩu lần đăng nhập kế: backend không có
 * cơ chế must-change (SysUserLogOnEntity/RevisePassword không
 * cột/cờ tương đương, kiểm 2026-12-26) nên chưa nối được; cần
 * cột + kiểm ở login (slice backend/session riêng), ghi ở
 * docs/authz-matrix.md.
 */

export type RevisePasswordPayload =
  | { ok: true; keyValue: string; userPassword: string }
  | { ok: false; error: string };

export function validateRevisePasswordPayload(
  raw: Record<string, unknown>,
): RevisePasswordPayload {
  let keyValue: string | null = null;
  let userPassword: string | null = null;
  for (const [k, v] of Object.entries(raw)) {
    const lower = k.toLowerCase();
    if (lower !== 'keyvalue' && lower !== 'userpassword') {
      return {
        ok: false,
        error: 'Tham số đặt lại mật khẩu không hợp lệ (chỉ tài khoản đích và mật khẩu mới)',
      };
    }
    if (typeof v !== 'string') {
      return { ok: false, error: 'Tham số đặt lại mật khẩu không đúng định dạng' };
    }
    if (lower === 'keyvalue') {
      if (keyValue !== null && keyValue !== v) {
        return { ok: false, error: 'Tài khoản đích không khớp giữa các tham số' };
      }
      keyValue = v;
    } else {
      if (userPassword !== null && userPassword !== v) {
        return { ok: false, error: 'Mật khẩu mới không khớp giữa các tham số' };
      }
      userPassword = v;
    }
  }
  const target = (keyValue ?? '').trim();
  if (!target || target.length > 128) {
    return { ok: false, error: 'Vui lòng chọn tài khoản cần đặt lại mật khẩu' };
  }
  const invalid = validatePersonalPasswordValue(userPassword);
  if (invalid) return { ok: false, error: invalid };
  return { ok: true, keyValue: target, userPassword: (userPassword as string).trim() };
}
