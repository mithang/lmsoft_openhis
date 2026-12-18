/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: ROUTE-INVENTORY.md. UI dùng các hàm thuần này để hiển thị lý do chặn
 * nhất quán; trạng thái LIVE (401 thật hay chưa) do BFF /api/connection-status
 * probe trực tiếp khi tải trang.
 * dot-162: module (GetMenuList), nhật ký (ssoadmin GetSysLogGridJson) và
 * vai trò chỉ-đọc (GetRoleGridJson) đã nối thật; cấu hình MRMS.API
 * SysConfig đã nối dot-160 nên gỡ mrms-api khỏi blocked.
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
    id: 'mrms-mainrecord',
    name: 'Trang đầu bệnh án — danh sách + chi tiết + lưu trữ',
    endpoint: 'cơ sở dữ liệu MRMS nội bộ',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại MRMS Web 5232 (quyết bộ nhớ/tắt tạm) hoặc thêm API hồ sơ vào API gốc.',
  },
  {
    id: 'mrms-receive',
    name: 'Ký nhận / mượn-trả hồ sơ + cây văn bản bệnh án',
    endpoint: 'cơ sở dữ liệu MRMS nội bộ',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại MRMS Web 5232 (quyết bộ nhớ/tắt tạm) hoặc thêm API nhận hồ sơ vào API gốc.',
  },
  {
    id: 'mrms-dict',
    name: 'Danh mục hồ sơ — khoa, phí, chi tiết phí, liên kết phí',
    endpoint: 'cơ sở dữ liệu MRMS nội bộ',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại MRMS Web 5232 (quyết bộ nhớ/tắt tạm) hoặc thêm API danh mục vào API gốc.',
  },
  {
    id: 'mrms-report-server',
    name: 'Báo cáo thống kê — sổ tử vong, bệnh tật, nội trú, phẫu thuật, lịch sử',
    endpoint: 'Mẫu in ngoài — chưa có cấu hình',
    kind: 'BLOCKED-NO-API',
    unlock: 'Cấu hình máy chủ báo cáo + orgId cho cổng mới, hoặc thêm API báo cáo vào API gốc.',
  },
  {
    id: 'mrms-common',
    name: 'Danh mục dùng chung — chẩn đoán, phẫu thuật, gây mê, khoa, đối tượng BN',
    endpoint: 'cơ sở dữ liệu MRMS/Base nội bộ',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại MRMS Web 5232 (quyết bộ nhớ/tắt tạm) hoặc thêm API danh mục chung vào API gốc.',
  },
  {
    id: 'mrms-history',
    name: 'Lịch sử bệnh nhân (nội trú / ngoại trú / phẫu thuật)',
    endpoint: 'cơ sở dữ liệu MRMS nội bộ',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại MRMS Web 5232 (quyết bộ nhớ/tắt tạm) hoặc thêm API lịch sử vào API gốc.',
  },
  {
    id: 'mrms-export',
    name: 'Xuất bảng trang đầu bệnh án (CSV)',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    kind: 'HARD-BAN',
    unlock: 'Không mở được bằng kiểm tra: thao tác gốc ghi tập tin CSV (tên tập tin cứng tên bệnh viện cũ) xuống đĩa máy chủ mỗi lần gọi — cấm gọi để kiểm tra. Chỉ làm lại thành xuất tập tin tải về có xác nhận khi có luồng xuất an toàn.',
  },
  {
    id: 'dcsoft',
    name: 'Trình soạn thảo DCSoft.Writer',
    endpoint: 'Trang xử lý văn bản gốc',
    kind: 'HARD-BAN',
    unlock: 'Không mở được: DCSoft.Writer là ActiveX Windows/IE-only; hệ thống gốc cũng trả lỗi tường minh.',
  },
  {
    id: 'home-default',
    name: 'Trang chủ mẫu (biểu đồ ngẫu nhiên)',
    endpoint: 'Biểu đồ.js với dữ liệu random',
    kind: 'HARD-BAN',
    unlock: 'Không mở: gốc là trang mẫu, số liệu sinh ngẫu nhiên mỗi lần tải, không có dữ liệu máy chủ. Bảng điều khiển mới chỉ đếm dữ liệu thật.',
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

/** Câu giải thích ngắn cho một loại chặn (dùng ở trang shell). */
export function blockKindExplainer(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Dữ liệu này cần mã truy cập dịch vụ. Mã truy cập dịch vụ đã nối; nếu vẫn lỗi, kiểm tra hệ thống xác thực — trang hiển thị trạng thái chặn thật thay vì số liệu giả.';
    case 'BLOCKED-NO-API':
      return 'Mục này chưa có API tương đương trong API gốc cho máy chủ gọi (bản gốc đọc cơ sở dữ liệu trực tiếp trong hệ thống MRMS Web gốc, đã shed). Cổng mới không ghi/đọc trực tiếp cơ sở dữ liệu, nên trang hiển thị trạng thái chặn thật thay vì số liệu giả.';
    case 'HARD-BAN':
      return 'Chức năng này hệ thống gốc cũng không làm được an toàn (ghi tập tin xuống đĩa máy chủ / giới hạn nhà cung cấp / chỉ chạy trên Windows), hoặc là trang mẫu với số liệu ngẫu nhiên. Không giả vờ chạy được.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}
