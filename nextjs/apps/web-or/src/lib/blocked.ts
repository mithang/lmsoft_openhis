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
    endpoint: 'POST api/system/GetMenuList',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.',
  },
  {
    id: 'orgs',
    name: 'Tổ chức',
    endpoint: 'POST api/organize/OrgList',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.',
  },
  {
    id: 'departments',
    name: 'Khoa / Phòng',
    endpoint: 'POST api/organize/GetsysDepartList',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.',
  },
  {
    id: 'users',
    name: 'Người dùng',
    endpoint: 'POST api/sysuser/GetSysUserPage',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.',
  },
  {
    id: 'user-info',
    name: 'Thông tin người dùng (vai trò/khoa)',
    endpoint: 'POST api/login/GetUserInfo + BuildLoginStatusOpr',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.',
  },
  {
    id: 'or-fee-report',
    name: 'Mẫu in báo cáo phí mổ (Report Server)',
    endpoint: 'ReportServer.HOST + DB OR nội bộ (chỉ OR Web 5231 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại OR Web 5231 + Report Server, hoặc thêm endpoint báo cáo vào OR.API 5331.',
  },
  {
    id: 'or-report',
    name: 'Mẫu in đăng ký / thông báo mổ (Report Server)',
    endpoint: 'ReportServer.HOST + DB OR nội bộ (chỉ OR Web 5231 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại OR Web 5231 + Report Server, hoặc thêm endpoint báo cáo vào OR.API 5331.',
  },
  {
    id: 'or-default',
    name: 'Dashboard mẫu của vendor (Home/Default)',
    endpoint: 'OR Web Views/Home/Default.cshtml — KPI 8/12/2/6/268, biểu đồ random, tin 2016',
    kind: 'HARD-BAN',
    unlock: 'Không mở được: số liệu là placeholder của chính vendor trong bản gốc — không copy số demo sang portal mới.',
  },
];

/** Nhãn tiếng Việt cho từng loại chặn. */
export function blockKindLabel(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Chưa kết nối được — kiểm tra JWT dịch vụ/AuthCenter (BLOCKED-JWT)';
    case 'BLOCKED-NO-API':
      return 'Chưa có đường API — chờ chạy lại dịch vụ .NET hoặc thêm endpoint (BLOCKED-NO-API)';
    case 'HARD-BAN':
      return 'Không hỗ trợ trong phiên bản này (HARD-BAN)';
  }
}

/** Giải thích ngắn gọn cho từng loại chặn (hiển thị kèm panel). */
export function blockKindExplainer(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Dữ liệu này cần JWT của BaseAPI .NET. BFF không tự tạo token — dùng JWT dịch vụ His.NextJS qua AuthCenter đã nối (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.';
    case 'BLOCKED-NO-API':
      return 'Dữ liệu này nằm trong DB nội bộ mà chỉ OR Web .NET đọc trực tiếp được; hiện chưa có endpoint API nào cho portal mới gọi. BFF không ghi/đọc trực tiếp DB.';
    case 'HARD-BAN':
      return 'Bản .NET gốc cũng không làm được mục này (dữ liệu demo của vendor / công nghệ Windows-only). Portal mới không giả vờ làm được.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}
