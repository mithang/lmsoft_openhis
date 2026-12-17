/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: ROUTE-INVENTORY.md. UI dùng các hàm thuần này để hiển thị lý do chặn
 * nhất quán; trạng thái LIVE (401 thật hay chưa) do BFF /api/connection-status
 * probe trực tiếp khi tải trang.
 *
 * Phân loại theo nơi đọc dữ liệu thật trong code Herp Web .NET:
 * - BLOCKED-JWT: dữ liệu qua BaseAPI 7001, cần JWT (menu/tổ chức/khoa/người
 *   dùng/thông tin người dùng; UALogin nhận phiên SSO).
 * - BLOCKED-NO-API: dữ liệu qua domain service/repo của Herp Web 5236 đọc thẳng
 *   DB NewtouchHIS_herp (HerpDb) + NewtouchHIS_Base (BaseDb) — không có endpoint
 *   API nào cho BFF gọi; Herp.API 5336 chỉ có Auth GetToken/GetTokenbyProxy
 *   (cần credential thật qua CheckPwd, đang SHED) + Default scaffold.
 * - HARD-BAN: báo cáo SSRS (.rdl, không có bản .NET Core) + trang Test stub.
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
    id: 'herp-report',
    name: 'Báo cáo SSRS',
    endpoint: 'Bản gốc — 13 mẫu báo cáo gốc, không có hệ thống gốc',
    kind: 'HARD-BAN',
    unlock: 'Không mở: cần làm lại báo cáo bằng công cụ báo cáo mới (hạng mục riêng, không giả dữ liệu).',
  },
];

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}

export function blockKindLabel(kind: BlockKind): string {
  if (kind === 'BLOCKED-JWT') return 'Chưa kết nối được — kiểm tra mã truy cập dịch vụ.';
  if (kind === 'BLOCKED-NO-API') return 'Chưa có đường API — chờ chạy lại dịch vụ .NET hoặc thêm API.';
  return 'Không làm được ở bản gốc — cấm làm lại.';
}

export function blockKindExplainer(kind: BlockKind): string {
  if (kind === 'BLOCKED-JWT')
    return 'Dữ liệu này cần mã truy cập dịch vụ. Mã truy cập dịch vụ đã nối; nếu vẫn lỗi, kiểm tra hệ thống xác thực — trang hiển thị trạng thái chặn thật thay vì số liệu giả. Cổng mới không tự tạo mã truy cập.';
  if (kind === 'BLOCKED-NO-API')
    return 'Mục này chưa có API tương đương trong API gốc cho máy chủ gọi (bản gốc đọc cơ sở dữ liệu trực tiếp trong hệ thống Herp Web gốc, đã tắt). Hiển thị trạng thái chặn thật, không danh sách giả.';
  return 'Hệ thống gốc cũng không làm được chức năng này (trang chưa triển khai hoặc mẫu in gốc không có), nên cổng mới không làm lại và không hiển thị dữ liệu giả.';
}
