/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: ROUTE-INVENTORY.md. UI dùng các hàm thuần này để hiển thị lý do chặn
 * nhất quán; trạng thái LIVE (401 thật hay chưa) do BFF /api/connection-status
 * probe trực tiếp khi tải trang.
 * dot-162: /sso-index đã nối menu thật GetMenuList + ứng dụng GetRegAppList
 * nên gỡ app-menu khỏi blocked.
 * dot-2000: gỡ clients-data — BFF /api/clients-data chỉ trả 503 chết,
 * không trang nào gọi (verify grep toàn web-sso); 2 action .NET
 * GetClientsDataJson/GetAsyncClientsDataJson vẫn BLOCKED-NO-API trong
 * ROUTE-INVENTORY #17/#18, không còn route giả vờ phục vụ chúng.
 * dot-2019: prune 12 mục catalog cũ (menu, orgs, departments, users, user-info, sso-adopt, shortcut-menu, duty-stats, roles, sys-users, notices, sys-module) — đã có
 * đường dữ liệu thật/đã chạy, không còn bị chặn; catalog chỉ giữ mục còn chặn thật.
 * /api/connection-status giữ nguyên contract probe/unlock (inline ở route).
 */

export type BlockKind = 'BLOCKED-JWT' | 'BLOCKED-NO-API' | 'HARD-BAN';

export interface BlockedIntegration {
  id: string;
  name: string;
  endpoint: string;
  kind: BlockKind;
  /** Điều kiện mở khóa, viết cho người đọc là cán bộ IT/bệnh viện. */
  unlock: string;
}

export const BLOCKED_INTEGRATIONS: BlockedIntegration[] = [
  {
    id: 'authcode',
    name: 'Mã xác minh đăng nhập',
    endpoint: 'Đăng nhập hệ thống gốc',
    kind: 'HARD-BAN',
    unlock: 'Không mở được: mã xác thực đang TẮT ở cấu hình hệ thống SSO và hệ thống gốc trả 404 khi tắt; không bật lại mã xác thực trong cổng mới.',
  },
];

/** Nhãn tiếng Việt cho từng loại chặn. */
export function blockKindLabel(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Chưa kết nối được — kiểm tra mã truy cập dịch vụ.';
    case 'BLOCKED-NO-API':
      return 'Chưa có đường API — chờ thêm API hoặc giữ ở hệ thống gốc';
    case 'HARD-BAN':
      return 'Không hỗ trợ trong phiên bản này';
  }
}

/** Câu giải thích ngắn cho một loại chặn (dùng ở trang shell). */
export function blockKindExplainer(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Dữ liệu này cần mã truy cập dịch vụ. Mã truy cập dịch vụ đã nối; nếu vẫn lỗi, kiểm tra hệ thống xác thực — trang hiển thị trạng thái chặn thật thay vì số liệu giả.';
    case 'BLOCKED-NO-API':
      return 'Dữ liệu nằm trong cơ sở dữ liệu qua dịch vụ nghiệp vụ của hệ thống SSO Web gốc, chưa có API nào cho cổng mới gọi. Cổng mới không ghi/đọc trực tiếp cơ sở dữ liệu, nên trang hiển thị trạng thái chặn thật thay vì số liệu giả.';
    case 'HARD-BAN':
      return 'Chức năng này hệ thống gốc cũng không làm được (mã xác thực đang tắt / giới hạn nhà cung cấp). Không giả vờ chạy được.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}
