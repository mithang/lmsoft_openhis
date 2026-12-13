/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: plan §11 (BLOCKER JWT BaseAPI) + ROUTE-INVENTORY.md của các portal
 * (MRQC §0, SSO §, MRMS, OR, Base Web, Herp, EMR, PDS, CIS, Base HOSP, Sett).
 * UI dùng các hằng này để hiển thị lý do chặn nhất quán trên mọi màn hình;
 * trạng thái LIVE (endpoint nào 401 thật) do `connection.ts` probe trực tiếp.
 */

export type BlockKind = 'BLOCKED-JWT' | 'BLOCKED-NO-API' | 'HARD-BAN';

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
  'BLOCKED-JWT': 'Chưa có JWT — cần quyền truy cập API',
  'BLOCKED-NO-API': 'Chưa có API — dữ liệu nằm ở web .NET đang dừng',
  'HARD-BAN': 'Không làm được — bản gốc cũng cấm',
} as const;

export const BLOCKED_INTEGRATIONS: BlockedIntegration[] = [
  {
    id: 'menu',
    name: 'Menu theo vai trò',
    endpoint: 'POST api/system/GetMenuList',
    kind: 'BLOCKED-JWT',
    unlock: 'Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016).',
  },
  {
    id: 'orgs',
    name: 'Tổ chức',
    endpoint: 'POST api/organize/OrgList',
    kind: 'BLOCKED-JWT',
    unlock: 'Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016).',
  },
  {
    id: 'departments',
    name: 'Khoa / Phòng',
    endpoint: 'POST api/organize/GetsysDepartList',
    kind: 'BLOCKED-JWT',
    unlock: 'Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016).',
  },
  {
    id: 'users',
    name: 'Người dùng',
    endpoint: 'POST api/sysuser/GetSysUserPage',
    kind: 'BLOCKED-JWT',
    unlock: 'Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016).',
  },
  {
    id: 'user-info',
    name: 'Thông tin người dùng (vai trò/khoa)',
    endpoint: 'POST api/login/GetUserInfo + BuildLoginStatusOpr',
    kind: 'BLOCKED-JWT',
    unlock:
      'Cần JWT BaseAPI + quyết auth mobile/F-API-01 (xem docs/auth.md): token AuthCenter mới cấp được vai trò/khoa.',
  },
  {
    id: 'mobile-token',
    name: 'Token cho app mobile (AuthCenter)',
    endpoint: 'GetTokenFromApi / GetAppToken (AuthCenter 8015/8016)',
    kind: 'BLOCKED-JWT',
    unlock:
      'Chờ user quyết auth mobile/F-API-01 (plan §7-Q4): cấp token endpoint cho mobile + chạy lại AuthCenter. App KHÔNG tự mint JWT, KHÔNG đoán credential, KHÔNG nhúng client secret.',
  },
  {
    id: 'sso-adopt',
    name: 'Nhận phiên SSO .NET về app mobile',
    endpoint: 'SSO 5208 + POST api/login/GetUserInfo',
    kind: 'BLOCKED-JWT',
    unlock: 'Cần JWT BaseAPI (xem mục token ở trên). Hiện chỉ đăng nhập bằng form.',
  },
] as const;

/** Tra cứu nhanh 1 mục chặn theo id (trả undefined nếu không có — không bịa). */
export function getBlockedIntegration(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((item) => item.id === id);
}
