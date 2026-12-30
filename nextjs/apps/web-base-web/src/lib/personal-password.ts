/**
 * Vòng 28 S2 (MustChangePassword, mẫu web-base-hosp dot-2396
 * X-26/A350): validate đổi mật khẩu cá nhân đúng PersonalInfo.cshtml
 * gốc (User/SubmitPersonalPassword): trim cả hai ô, thiếu -> lỗi
 * nhập, không khớp -> lỗi khớp, độ phức tạp regex gốc
 * /^(?![0-9]+$)(?![a-zA-Z]+$)\S{6,16}$/ (6-16 ký tự không khoảng
 * trắng, gồm cả chữ cái và số). Backend HOSP.API
 * User_SubmitPersonalPassword/SysUserDmnService.RevisePassword không
 * ép độ phức tạp nên BFF phải ép phía server, không chỉ ở UI.
 * Hàm thuần, không log/echo mật khẩu trong thông báo lỗi.
 */
export const PERSONAL_PASSWORD_REGEX = /^(?![0-9]+$)(?![a-zA-Z]+$)\S{6,16}$/;

/**
 * Mẫu hosp dot-2801 (X-26): regex gốc chỉ loại toàn-số/toàn-chữ
 * ASCII nên mật khẩu toàn số fullwidth hay toàn chữ fullwidth vẫn
 * qua, và \S cho cả ký tự điều khiển (NUL/C1) vào mật khẩu gửi
 * backend. Ép thêm: có chữ cái Unicode thật + chữ số Unicode thật,
 * không ký tự điều khiển — mật khẩu tiếng Việt có dấu + số vẫn hợp
 * lệ như gốc.
 */
function isComplexEnough(next: string): boolean {
  if (!PERSONAL_PASSWORD_REGEX.test(next)) return false;
  if (!/\p{L}/u.test(next) || !/\p{Nd}/u.test(next)) return false;
  return ![...next].some((ch) => {
    const code = ch.codePointAt(0) ?? 0;
    return code <= 0x1f || (code >= 0x7f && code <= 0x9f);
  });
}

export function validatePersonalPassword(
  newpwd: unknown,
  renewpwd: unknown,
): string | null {
  const next = typeof newpwd === 'string' ? newpwd.trim() : '';
  const again = typeof renewpwd === 'string' ? renewpwd.trim() : '';
  if (!next || !again) return 'Vui lòng nhập mật khẩu mới và nhập lại mật khẩu mới';
  if (next !== again) return 'Hai lần nhập mật khẩu không khớp';
  if (!isComplexEnough(next)) {
    return 'Mật khẩu chưa đủ phức tạp: 6-16 ký tự, phải bao gồm chữ cái và số';
  }
  return null;
}

/** Chỉ mật khẩu mới đơn lẻ (đường /api/base không có ô nhập lại). */
export function validatePersonalPasswordValue(newpwd: unknown): string | null {
  const next = typeof newpwd === 'string' ? newpwd.trim() : '';
  if (!next) return 'Vui lòng nhập mật khẩu mới';
  if (!isComplexEnough(next)) {
    return 'Mật khẩu chưa đủ phức tạp: 6-16 ký tự, phải bao gồm chữ cái và số';
  }
  return null;
}
