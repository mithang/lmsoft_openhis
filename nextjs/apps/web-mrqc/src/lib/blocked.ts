/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: ROUTE-INVENTORY.md. UI dùng các hàm thuần này để hiển thị lý do chặn
 * nhất quán; trạng thái LIVE (401 thật hay chưa) do BFF /api/connection-status
 * probe trực tiếp khi tải trang.
 */

export type BlockKind = 'BLOCKED-JWT' | 'BLOCKED-NO-API' | 'HARD-BAN' | 'BLOCKED-NO-DATA';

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
    endpoint: 'Dữ liệu thật từ hệ thống gốc',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã kết nối bằng quyền truy cập của hệ thống; nếu vẫn lỗi, kiểm tra hệ thống xác thực.',
  },
  {
    id: 'orgs',
    name: 'Tổ chức',
    endpoint: 'Dữ liệu thật từ hệ thống gốc',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã kết nối bằng quyền truy cập của hệ thống; nếu vẫn lỗi, kiểm tra hệ thống xác thực.',
  },
  {
    id: 'departments',
    name: 'Khoa / Phòng',
    endpoint: 'Dữ liệu thật từ hệ thống gốc',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã kết nối bằng quyền truy cập của hệ thống; nếu vẫn lỗi, kiểm tra hệ thống xác thực.',
  },
  {
    id: 'users',
    name: 'Người dùng',
    endpoint: 'Dữ liệu thật từ hệ thống gốc',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã kết nối bằng quyền truy cập của hệ thống; nếu vẫn lỗi, kiểm tra hệ thống xác thực.',
  },
  {
    id: 'user-info',
    name: 'Thông tin người dùng (vai trò/khoa)',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã kết nối bằng quyền truy cập của hệ thống; nếu vẫn lỗi, kiểm tra hệ thống xác thực.',
  },
  {
    id: 'mrqc-score',
    name: 'Điểm kiểm soát chất lượng',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    kind: 'BLOCKED-NO-DATA',
    unlock:
      'Đường kết nối chạy được nhưng mẫu điểm kiểm tra chất lượng đang dùng = 0 dòng, dữ liệu rỗng — dừng, mở lại khi mẫu có điểm kiểm tra chất lượng.',
  },
  {
    id: 'mrqc-full-preview',
    name: 'Xem trước toàn văn hồ sơ',
    endpoint: 'Cây văn bản thật ở trang Xem trước hồ sơ; toàn văn chưa có đường đọc',
    kind: 'BLOCKED-NO-API',
    unlock: 'Thêm đường đọc toàn văn hồ sơ rồi mới nối xem trước toàn văn.',
  },
  {
    id: 'dcsoft',
    name: 'Trình soạn thảo DCSoft.Writer',
    endpoint: 'Trang xử lý văn bản gốc',
    kind: 'HARD-BAN',
    unlock: 'Không mở được: trình soạn thảo này chỉ chạy trên Windows với trình duyệt Internet Explorer cũ; hệ thống gốc cũng trả lỗi tường minh.',
  },
];

/** Nhãn tiếng Việt cho từng loại chặn. */
export function blockKindLabel(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Chưa kết nối được — kiểm tra quyền truy cập của hệ thống.';
    case 'BLOCKED-NO-API':
      return 'Chưa có đường kết nối dữ liệu — chờ chạy lại dịch vụ gốc hoặc bổ sung kết nối';
    case 'BLOCKED-NO-DATA':
      return 'Chạy được nhưng mẫu chưa có dữ liệu thật để hiển thị';
    case 'HARD-BAN':
      return 'Không hỗ trợ trong phiên bản này';
  }
}

/** Câu giải thích ngắn cho một loại chặn (dùng ở trang shell). */
export function blockKindExplainer(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Dữ liệu này cần quyền truy cập của hệ thống. Hệ thống đã kết nối bằng quyền này; nếu vẫn lỗi, kiểm tra hệ thống xác thực — trang hiển thị trạng thái chặn thật thay vì số liệu giả.';
    case 'BLOCKED-NO-API':
      return 'Mục này chưa có đường kết nối dữ liệu tương đương ở hệ thống gốc (bản gốc đọc cơ sở dữ liệu trực tiếp trong cổng kiểm soát chất lượng gốc, nay đã ngừng chạy). Cổng mới không ghi/đọc trực tiếp cơ sở dữ liệu, nên trang hiển thị trạng thái chặn thật thay vì số liệu giả.';
    case 'BLOCKED-NO-DATA':
      return 'Đường kết nối và xác thực đều chạy được, nhưng bảng dữ liệu mẫu đang rỗng nên hệ thống gốc trả rỗng/không tìm thấy dữ liệu. Trang hiển thị trạng thái chặn thật thay vì số liệu giả; mở lại khi mẫu có dữ liệu thật (quyết người dùng, không tự ghi dữ liệu giả).';
    case 'HARD-BAN':
      return 'Chức năng này hệ thống gốc cũng không làm được (giới hạn nhà cung cấp / chỉ chạy trên Windows). Không giả vờ chạy được.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}

// ---------------------------------------------------------------------------
// Tích hợp ĐÃ XONG / ĐÃ DỪNG (dot-86 #90) — tách khỏi BLOCKED_INTEGRATIONS
// (chỉ chứa mục đang chặn) để unit test đếm chặn không đổi.
// ---------------------------------------------------------------------------

export interface CompletedIntegration {
  id: string;
  name: string;
  endpoint: string;
  note: string;
}

/** Tính năng đã làm được thật (DONE) — ghi rõ giới hạn, không bịa thêm. */
export const COMPLETED_INTEGRATIONS: CompletedIntegration[] = [
  {
    id: 'qc-patients',
    name: 'Danh sách hồ sơ chờ kiểm soát chất lượng',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    note: 'Đã xong — danh sách hồ sơ thật qua dịch vụ quản trị bằng quyền truy cập của cổng web.',
  },
  {
    id: 'qc-score',
    name: 'Chấm điểm kiểm soát chất lượng',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    note: 'Đã xong — bọc bản gốc, đọc/ghi điểm thật.',
  },
  {
    id: 'qc-apply',
    name: 'Đơn xin bệnh án + phê duyệt',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    note: 'Đã xong — danh sách và phê duyệt đúng luồng gốc.',
  },
  {
    id: 'qc-items',
    name: 'Hạng mục kiểm soát chất lượng',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    note: 'Đã xong — bảo trì hạng mục thật qua bản gốc.',
  },
  {
    id: 'qc-messages',
    name: 'Tin nhắn kiểm soát chất lượng',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    note: 'Đã xong — gửi tin, tin đã gửi, tin chờ xử lý, đúng ứng dụng MRQC như gốc.',
  },
  {
    id: 'qc-inspection',
    name: 'Cận lâm sàng xét nghiệm/kiểm tra',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    note: 'Đã xong — trang cận lâm sàng đọc thật qua dịch vụ quản trị.',
  },
  {
    id: 'drg-group',
    name: 'Nhóm DRG theo hồ sơ',
    endpoint: 'Dữ liệu thật từ hệ thống gốc',
    note: 'Đã xong — chỉ mã nhóm DRG kèm trạng thái/thông báo, không có tên DRG.',
  },
  {
    id: 'drg-group-list',
    name: 'Nhóm DRG hàng loạt',
    endpoint: 'Dữ liệu thật từ hệ thống gốc',
    note: 'Đã xong — 2 hồ sơ kiểm chứng (01000 thật và 22058878 ví dụ nhà cung cấp).',
  },
];

/** Tính năng ĐÃ DỪNG có chủ đích (không làm, ghi rõ lý do). */
export const STOPPED_INTEGRATIONS: CompletedIntegration[] = [
  {
    id: 'drg-group-xls',
    name: 'Nhóm DRG từ tập tin Excel',
    endpoint: 'Dữ liệu thật từ hệ thống gốc',
    note: 'DỪNG — cần tập tin tải lên thật, chưa có.',
  },
];

export function findCompleted(id: string): CompletedIntegration | undefined {
  return COMPLETED_INTEGRATIONS.find((b) => b.id === id);
}

export function findStopped(id: string): CompletedIntegration | undefined {
  return STOPPED_INTEGRATIONS.find((b) => b.id === id);
}
