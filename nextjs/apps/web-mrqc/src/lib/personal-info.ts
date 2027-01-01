/**
 * Thông tin cá nhân của chính tài khoản đăng nhập (mục 30
 * SysUser/PersonalInfo, vòng 18 S6).
 *
 * Gốc MRQC: header "Thông tin cá nhân" trỏ
 * /SystemManage/SysUser/PersonalInfo, action chỉ trả trang thông báo
 * SysManageNotice vì MRQC không có view SysUser của nhà cung cấp
 * (SysUserController.cs, D-NX28-AUDIT-003) và không có form đổi mật
 * khẩu (RevisePassword chỉ có ở HOSP/PDS). Phía Next.js xây trang
 * thật: danh tính lấy từ phiên máy chủ, hồ sơ tra qua
 * GetSysUserPage với từ khóa là tài khoản của phiên.
 *
 * ownProfileOf là chốt an toàn của trang: chỉ nhận dòng khớp CẢ tài
 * khoản (trim hai phía, không phân biệt hoa/thường như
 * findUserByAccount) LẪN mã người dùng của phiên. Khớp tài khoản mà
 * lệch mã người dùng (trùng mã sau trim, dữ liệu gốc lệch) thì coi
 * như không tìm thấy — tuyệt đối không hiện hồ sơ của người khác
 * dưới tiêu đề thông tin cá nhân. Thiếu tài khoản hoặc mã người
 * dùng trong phiên cũng không khớp dòng nào.
 */
export function ownProfileOf<T extends { account?: string | null; id?: string | null }>(
  rows: readonly T[],
  account: string | null | undefined,
  userId: string | null | undefined,
): T | undefined {
  const wantAccount = (account ?? '').trim().toLowerCase();
  const wantId = (userId ?? '').trim().toLowerCase();
  if (!wantAccount || !wantId) return undefined;
  return rows.find(
    (r) =>
      typeof r.account === 'string' &&
      r.account.trim().toLowerCase() === wantAccount &&
      typeof r.id === 'string' &&
      r.id.trim().toLowerCase() === wantId,
  );
}
