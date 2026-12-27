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
 * Buộc đổi mật khẩu lần đăng nhập kế dot-2865 (X-26): cột DB
 * Sys_UserLogOn.MustChangePassword, domain RevisePassword đặt cờ
 * cùng UPDATE mật khẩu tạm, login/operator mang cờ, BFF phiên hạn
 * chế + UI /doi-mat-khau ép đổi, tự đổi xóa cờ. Ack
 * mustChangeEnforced=false chỉ còn khi chưa chạy DDL/backend cũ.
 *
 * dot-2854 (review153 X-26): sinh mật khẩu tạm ngẫu nhiên phía
 * client (crypto, hiển thị 1 lần cho admin bàn giao, không lưu
 * trữ/log) + BFF trả mustChangePassword/mustChangeEnforced tường
 * minh để UI không trình bày must-change là đã ép khi chưa ép.
 */

const TEMP_LETTERS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ';
const TEMP_DIGITS = '23456789';

function cryptoRandomBelow(max: number): number {
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / max) * max;
  do {
    globalThis.crypto.getRandomValues(buf);
  } while (buf[0] >= limit);
  return buf[0] % max;
}

/**
 * Mật khẩu tạm 12 ký tự (8 chữ + 4 số, bỏ 0/O/1/l/I dễ nhầm khi
 * đọc/bàn giao), luôn qua validatePersonalPasswordValue. Nguồn
 * ngẫu nhiên tiêm được để test tất định; mặc định Web Crypto
 * rejection-sampling, không Math.random.
 */
export function generateTemporaryPassword(
  randomBelow: (max: number) => number = cryptoRandomBelow,
): string {
  const chars: string[] = [];
  for (let i = 0; i < 8; i++) chars.push(TEMP_LETTERS[randomBelow(TEMP_LETTERS.length)]);
  for (let i = 0; i < 4; i++) chars.push(TEMP_DIGITS[randomBelow(TEMP_DIGITS.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomBelow(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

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
