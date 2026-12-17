/**
 * Trạng thái chặn tích hợp mobile — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 *
 * dot-160 sửa nhãn cũ BLOCKED-JWT: JWT phía WEB đã mở từ 2026-12-13 — BFF Next.js
 * giữ credential dịch vụ svc-nextjs + gọi AuthCenter GetAppToken (AppId His.NextJS,
 * friend row Sys_Auth_AppFriend) ở phía MÁY CHỦ, token không ra browser.
 * App mobile KHÔNG có máy chủ đi kèm: nhúng credential/secret dịch vụ vào client
 * là không an toàn, route BFF web lại đòi cookie phiên SSO mà app không có, và
 * danh tính CheckPwd (AllowAnonymous) không có chữ ký để trình cho BFF (gửi userId
 * trần = mạo danh). Vì vậy endpoint JWT-gated vẫn 401 khi gọi thẳng từ app —
 * chặn KIẾN TRÚC, chờ quyết định cấp token cho mobile (F-API-01): vd endpoint
 * backend đổi đăng nhập đã xác minh lấy token ngắn hạn mang user/vai trò.
 * Phần đọc được đã nối thật: CheckPwd, cách dùng/dạng bào chế thuốc
 * (AllowAnonymous) và Sett.API tokenless (tab Bệnh nhân/Hàng đợi...).
 * Trạng thái LIVE do `connection.ts` probe trực tiếp.
 */

export type BlockKind = 'BLOCKED-MOBILE-TOKEN' | 'BLOCKED-NO-API' | 'HARD-BAN';

export interface BlockedIntegration {
  id: string;
  name: string;
  endpoint: string;
  kind: BlockKind;
  /** Điều kiện mở khóa, viết cho cán bộ IT/bệnh viện. */
  unlock: string;
}

/** Nhãn tiếng Việt cho từng loại chặn. */
export const BLOCK_KIND_LABEL: Record<BlockKind, string> = {
  'BLOCKED-MOBILE-TOKEN': 'Chưa có token cho app mobile — token web chỉ cấp qua máy chủ',
  'BLOCKED-NO-API': 'Chưa có API — dữ liệu nằm ở web .NET đang dừng',
  'HARD-BAN': 'Không làm được — bản gốc cũng cấm',
} as const;

const MOBILE_TOKEN_UNLOCK =
  'Token web đã mở qua máy chủ nhưng app mobile không giữ được thông tin xác thực dịch vụ và không có phiên đăng nhập chung để gọi qua máy chủ. Cần quyết kiến trúc token mobile/F-API-01: máy chủ cấp token ngắn hạn sau đăng nhập đã xác minh. App không tự tạo token, không nhúng thông tin xác thực.';

export const BLOCKED_INTEGRATIONS: BlockedIntegration[] = [
  {
    id: 'menu',
    name: 'Menu theo vai trò',
    endpoint: 'POST api/system/GetMenuList',
    kind: 'BLOCKED-MOBILE-TOKEN',
    unlock: MOBILE_TOKEN_UNLOCK,
  },
  {
    id: 'orgs',
    name: 'Tổ chức',
    endpoint: 'POST api/organize/OrgList',
    kind: 'BLOCKED-MOBILE-TOKEN',
    unlock: MOBILE_TOKEN_UNLOCK,
  },
  {
    id: 'departments',
    name: 'Khoa / Phòng',
    endpoint: 'POST api/organize/GetsysDepartList',
    kind: 'BLOCKED-MOBILE-TOKEN',
    unlock: MOBILE_TOKEN_UNLOCK,
  },
  {
    id: 'users',
    name: 'Người dùng',
    endpoint: 'POST api/sysuser/GetSysUserPage',
    kind: 'BLOCKED-MOBILE-TOKEN',
    unlock: MOBILE_TOKEN_UNLOCK,
  },
  {
    id: 'user-info',
    name: 'Thông tin người dùng (vai trò/khoa)',
    endpoint: 'POST api/login/GetUserInfo + BuildLoginStatusOpr',
    kind: 'BLOCKED-MOBILE-TOKEN',
    unlock:
      'Cần token mobile mang vai trò/khoa (quyết xác thực mobile/F-API-01). Đăng nhập hiện chỉ xác minh danh tính, không cấp token.',
  },
  {
    id: 'mobile-token',
    name: 'Token cho app mobile',
    endpoint: 'Điểm cuối API cấp token mobile (chưa có; chỉ dùng ở máy chủ)',
    kind: 'BLOCKED-MOBILE-TOKEN',
    unlock: MOBILE_TOKEN_UNLOCK,
  },
  {
    id: 'sso-adopt',
    name: 'Nhận phiên đăng nhập chung về app mobile',
    endpoint: 'SSO 5208 + POST api/login/GetUserInfo',
    kind: 'BLOCKED-MOBILE-TOKEN',
    unlock:
      'Cần token mobile (mục trên). Hiện app đăng nhập bằng biểu mẫu riêng và mở cổng đăng nhập chung trên trình duyệt khi cần.',
  },
] as const;

/** Tra cứu nhanh 1 mục chặn theo id (trả undefined nếu không có — không bịa). */
export function getBlockedIntegration(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((item) => item.id === id);
}
