/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: ROUTE-INVENTORY.md. UI dùng các hàm thuần này để hiển thị lý do chặn
 * nhất quán; trạng thái LIVE (401 thật hay chưa) do BFF /api/connection-status
 * probe trực tiếp khi tải trang.
 *
 * Điểm khác SSO (P2): Base Web KHÔNG có action GetModuleDataJson — menu của nó
 * là STATIC hardcode trong Views/Home/Index.cshtml (data-loadnavtree='false'),
 * nên không có integration "menu động" nào từ Web; menu theo vai trò chỉ còn là
 * probe BaseAPI GetMenuList. Toàn bộ dữ liệu danh mục (17 controller) đọc
 * repository/domain service TRỰC TIẾP trong Base Web .NET 5238 — không có
 * endpoint BaseAPI tương đương cho BFF gọi (BLOCKED-NO-API).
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

const JWT_UNLOCK =
  'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.';
const NO_API_UNLOCK =
  'Dữ liệu nằm trong cơ sở dữ liệu qua kho dữ liệu/dịch vụ nghiệp vụ của hệ thống Base Web gốc, chưa có điểm cuối API cho cổng mới. Cần thêm điểm cuối API (BaseAPI hoặc API riêng) hoặc giữ trang này ở hệ thống gốc.';

export const BLOCKED_INTEGRATIONS: BlockedIntegration[] = [
  {
    id: 'menu',
    name: 'Menu theo vai trò',
    endpoint: 'Dữ liệu thật qua API',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực. Lưu ý: menu hiển thị của Base Web là menu cố định (không lọc theo vai trò) nên kể cả khi mở khóa, thanh bên vẫn giữ 3 nhóm cố định như hệ thống gốc.',
  },
  {
    id: 'reg-apps',
    name: 'Ứng dụng đã đăng ký',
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
    unlock: JWT_UNLOCK,
  },
  {
    id: 'sso-adopt',
    name: 'Nhận phiên SSO gốc về cổng mới (đăng nhập một lần)',
    endpoint: 'Đăng nhập một lần qua SSO',
    kind: 'BLOCKED-JWT',
    unlock:
      'Đăng nhập một lần đã chạy thật 11/11 cổng: đăng nhập SSO một lần, vào cổng đã có phiên. Mục này giữ để ghi lịch sử chặn cũ.',
  },
  {
    id: 'clients-data',
    name: 'Dữ liệu dùng chung phía trình duyệt (từ điển + tổ chức cấp cao nhất)',
    endpoint: 'Hệ thống Base Web gốc',
    kind: 'BLOCKED-NO-API',
    unlock: NO_API_UNLOCK,
  },
  {
    id: 'master-data',
    name: 'Dữ liệu danh mục quản trị (17 nhóm nghiệp vụ: từ điển, cơ sở, ứng dụng, cấu hình, thuốc, phục hồi, chẩn đoán...)',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    kind: 'BLOCKED-NO-API',
    unlock: NO_API_UNLOCK,
  },
  {
    id: 'unique-value',
    name: 'Sinh giá trị duy nhất cho trường nghiệp vụ',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    kind: 'HARD-BAN',
    unlock:
      'Không mở được: thao tác này GHI vào cơ sở dữ liệu Sett thật (sinh số chứng từ) nên KHÔNG BAO GIỜ được gọi để kiểm tra đọc. Chỉ dùng trong luồng ghi thật khi đã có điểm cuối ghi chính thức.',
  },
  {
    id: 'authcode',
    name: 'Mã xác minh đăng nhập',
    endpoint: 'Đăng nhập hệ thống gốc',
    kind: 'HARD-BAN',
    unlock:
      'Không mở được: mã xác thực đang TẮT ở cấu hình hệ thống Base Web và hệ thống gốc trả 404 khi tắt; không bật lại mã xác thực trong cổng mới.',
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
      return 'Dữ liệu nằm trong cơ sở dữ liệu qua kho dữ liệu/dịch vụ nghiệp vụ của hệ thống Base Web gốc, chưa có API nào cho cổng mới gọi. Cổng mới không ghi/đọc trực tiếp cơ sở dữ liệu, nên trang hiển thị trạng thái chặn thật thay vì số liệu giả.';
    case 'HARD-BAN':
      return 'Chức năng này hệ thống gốc cũng không làm được (mã xác thực đang tắt API ghi cơ sở dữ liệu bị cấm gọi như kiểm tra). Không giả vờ chạy được.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}
