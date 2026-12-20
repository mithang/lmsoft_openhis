/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: ROUTE-INVENTORY.md. UI dùng các hàm thuần này để hiển thị lý do chặn
 * nhất quán; trạng thái LIVE (401 thật hay chưa) do BFF /api/connection-status
 * probe trực tiếp khi tải trang.
 * dot-162: module (GetMenuList), nhật ký (ssoadmin GetSysLogGridJson) và
 * vai trò chỉ-đọc (GetRoleGridJson) đã nối thật; cấu hình MRMS.API
 * SysConfig đã nối dot-160 nên gỡ mrms-api khỏi blocked.
 * dot-2004 prune đối chiếu code thật tại base a718059fa: gỡ 5 mục
 * BLOCKED-JWT cũ (menu/orgs/departments/users/user-info — đã nối qua
 * BFF menu, danh-muc/khoa, nguoi-dung, connection-status probe live)
 * và 5 mục BLOCKED-NO-API cũ (mrms-mainrecord/mrms-receive/mrms-dict/
 * mrms-common/mrms-history — đã có endpoint thật trong
 * mrms-parity-allowlist: MainRecord/Record/MrDept/MrFee/MrFeeItem/
 * MrFeeRel/Common/PatientHistory, dot-153). Chỉ giữ mục còn chặn thật:
 * mẫu in report-server gốc (thống kê đã qua ReportStats/Query) và
 * 3 HARD-BAN (export CSV đĩa máy chủ, DCSoft, trang mẫu ngẫu nhiên).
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
    id: 'mrms-report-server',
    name: 'Mẫu in báo cáo gốc (report server) — thống kê đã có qua ReportStats',
    endpoint: 'Mẫu in ngoài — chưa có cấu hình',
    kind: 'BLOCKED-NO-API',
    unlock: 'Thống kê dữ liệu thật đã chạy qua ReportStats/Query; chỉ mẫu in gốc còn cần cấu hình máy chủ báo cáo + orgId cho cổng mới.',
  },
  {
    id: 'mrms-export',
    name: 'Xuất bảng trang đầu bệnh án (CSV)',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    kind: 'HARD-BAN',
    unlock: 'Xuất gốc không mở được bằng kiểm tra: thao tác gốc ghi tập tin CSV (tên tập tin cứng tên bệnh viện cũ) xuống đĩa máy chủ mỗi lần gọi — cấm gọi để kiểm tra. Danh sách trang đầu đã tải được dạng CSV qua nút tải trên trang Trang đầu bệnh án (dữ liệu lưới thật, tối đa 500 dòng đầu); mẫu xuất gốc chỉ làm lại khi có luồng xuất an toàn được xác nhận.',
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
