/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: ROUTE-INVENTORY.md. UI dùng các hàm thuần này để hiển thị lý do chặn
 * nhất quán; trạng thái LIVE (401 thật hay chưa) do BFF /api/connection-status
 * probe trực tiếp khi tải trang.
 *
 * Phân loại theo nơi đọc dữ liệu thật trong code OR Web .NET:
 * - BLOCKED-JWT: dữ liệu qua BaseAPI 7001, cần JWT (menu/tổ chức/khoa/người
 *   dùng/thông tin người dùng; UALogin nhận phiên SSO).
 * - BLOCKED-NO-API: dữ liệu qua domain service/repo của OR Web 5231 đọc thẳng
 *   DB Newtouch_OR (OrDb) — không có endpoint API nào cho BFF gọi; OR.API 5331
 *   chỉ có ORPatList (cần token mà GetToken từ chối cấp — GETTOKEN_DISABLED)
 *   và Default/Query (cấu hình, không phải dữ liệu mổ).
 * - HARD-BAN: Home/Default — KPI demo (8/12/2/6/268), biểu đồ random, tin 2016
 *   là placeholder của chính vendor trong bản gốc — không copy sang đây.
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
    id: 'menu',
    name: 'Menu theo vai trò',
    endpoint: 'Dữ liệu thật qua API',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.',
  },
  {
    id: 'orgs',
    name: 'Tổ chức',
    endpoint: 'Dữ liệu thật qua API',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.',
  },
  {
    id: 'departments',
    name: 'Khoa / Phòng',
    endpoint: 'Dữ liệu thật qua API',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.',
  },
  {
    id: 'users',
    name: 'Người dùng',
    endpoint: 'Dữ liệu thật qua API',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.',
  },
  {
    id: 'user-info',
    name: 'Thông tin người dùng (vai trò/khoa)',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.',
  },
  {
    id: 'or-fee-report',
    name: 'Mẫu in báo cáo phí mổ (Report Server)',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    kind: 'BLOCKED-NO-API',
    unlock: 'Mở lại hệ thống OR gốc + mẫu in gốc, hoặc thêm API báo cáo.',
  },
  {
    id: 'or-report',
    name: 'Mẫu in đăng ký / thông báo mổ (Report Server)',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    kind: 'BLOCKED-NO-API',
    unlock: 'Mở lại hệ thống OR gốc + mẫu in gốc, hoặc thêm API báo cáo.',
  },
  {
    id: 'or-default',
    name: 'Bảng điều khiển mẫu của nhà cung cấp',
    endpoint: 'Trang chủ mẫu của nhà cung cấp — số liệu mẫu, biểu đồ ngẫu nhiên, tin 2016',
    kind: 'HARD-BAN',
    unlock: 'Không mở được: số liệu là số liệu mẫu của chính nhà cung cấp trong hệ thống gốc — không sao chép số mẫu sang cổng mới.',
  },
];

/** Nhãn tiếng Việt cho từng loại chặn. */
export function blockKindLabel(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Chưa kết nối được — kiểm tra mã truy cập dịch vụ.';
    case 'BLOCKED-NO-API':
      return 'Chưa có đường API — chờ chạy lại dịch vụ gốc hoặc thêm API';
    case 'HARD-BAN':
      return 'Không hỗ trợ trong phiên bản này';
  }
}

/** Giải thích ngắn gọn cho từng loại chặn (hiển thị kèm panel). */
export function blockKindExplainer(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Dữ liệu này cần mã truy cập của BaseAPI. Cổng mới không tự tạo mã truy cập — dùng mã truy cập dịch vụ đã nối; nếu vẫn lỗi, kiểm tra hệ thống xác thực.';
    case 'BLOCKED-NO-API':
      return 'Dữ liệu này nằm trong cơ sở dữ liệu nội bộ mà chỉ hệ thống OR Web gốc đọc trực tiếp được; hiện chưa có API nào cho cổng mới gọi. Cổng mới không ghi/đọc trực tiếp cơ sở dữ liệu.';
    case 'HARD-BAN':
      return 'Hệ thống gốc cũng không làm được mục này (dữ liệu mẫu của nhà cung cấp / công nghệ chỉ chạy trên Windows). Cổng mới không giả vờ làm được.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}
