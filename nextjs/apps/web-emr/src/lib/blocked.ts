/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: ROUTE-INVENTORY.md + contract dot-145. UI dùng các hàm thuần này để
 * hiển thị lý do chặn nhất quán; trạng thái LIVE do BFF probe khi tải trang.
 *
 * dot-145: EMR.API 5335 đã có endpoint Emr/* bọc domain gốc (bệnh nhân, văn
 * bản, điều dưỡng, cấu trúc, quy tắc, Blctgl, Blys, ngoại trú, trang bìa,
 * báo cáo BASY, phân công mẫu) nên các mục BLOCKED-NO-API tương ứng đã gỡ.
 * dot-160: phí/BHYT chi tiết đã có EMR.API GetPatientFeeDetail/
 * GetPatientInsuranceFee nên gỡ emr-fee khỏi blocked.
 * dot-162: cấu hình EMR (Default/SysConfig*), SysStaff (GetStaffList),
 * nhật ký (ssoadmin GetSysLogGridJson), print-data YzPreView
 * (GetPrintCqyz/Lsyz/GetInpatInfo/GetPrintHljl) và điểm QC
 * (Manage MRQCScore/GetMrqcScore) đã nối thật nên gỡ khỏi blocked.
 * Còn chặn thật:
 * - BLOCKED-JWT: menu/tổ chức/khoa/người dùng/thông tin người dùng qua
 *   BaseAPI 7001 cần JWT (trang chủ/module đã nối JWT dịch vụ dot-160).
 * - HARD-BAN: Home/Default (biểu đồ random vendor), Blys/toCS (ghi file máy
 *   chủ), soạn mẫu + DCSoft DCWriter (Windows-only; editor web cơ bản ở
 *   /ghi-chep/soan-thao thay phần soạn văn bản, không tương đương DCWriter).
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
    id: 'emr-template',
    name: 'Soạn/sửa nội dung mẫu bệnh án (trình soạn mẫu DCSoft)',
    endpoint: 'Hệ thống EMR gốc — chỉ DCSoft DCWriter; không làm theo hợp đồng gốc',
    kind: 'HARD-BAN',
    unlock: 'Không mở được: trình soạn mẫu dùng DCSoft DCWriter (ActiveX/COM chỉ chạy trên Windows) và ghi tập tin mẫu xuống đĩa máy chủ. Phân công quyền mẫu đã nối thật ở /mau-benh-an/cau-hinh; không sửa mẫu gốc.',
  },
  {
    id: 'emr-dcsoft',
    name: 'Trình soạn bệnh án DCSoft DCWriter',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    kind: 'HARD-BAN',
    unlock: 'Không mở được trên cổng web hiện đại: trình soạn gốc chỉ chạy trên Windows. Trình soạn web cơ bản ở /ghi-chep/soan-thao thay phần soạn văn bản với giới hạn đã ghi rõ (không trường cấu trúc/ký số DCWriter).',
  },
  {
    id: 'emr-default',
    name: 'Bảng điều khiển mẫu của nhà cung cấp',
    endpoint: 'Trang chủ mẫu của nhà cung cấp — biểu đồ sinh số ngẫu nhiên mỗi lần tải',
    kind: 'HARD-BAN',
    unlock: 'Không mở được: số liệu là số liệu mẫu của chính nhà cung cấp trong hệ thống gốc — không sao chép số mẫu sang cổng mới.',
  },
  {
    id: 'emr-tocs',
    name: 'Tạo mô tả nguồn dữ liệu',
    endpoint: 'Hệ thống EMR gốc — ghi tập tin xuống đĩa máy chủ mỗi lần gọi',
    kind: 'HARD-BAN',
    unlock: 'Không mở được: API ghi tập tin xuống đĩa máy chủ — không gọi dưới bất kỳ hình thức nào.',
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
      return 'Dữ liệu này nằm trong cơ sở dữ liệu nội bộ mà chỉ hệ thống EMR Web gốc đọc trực tiếp được; hiện chưa có API nào cho cổng mới gọi. Cổng mới không ghi/đọc trực tiếp cơ sở dữ liệu.';
    case 'HARD-BAN':
      return 'Hệ thống gốc cũng không làm được mục này (dữ liệu mẫu của nhà cung cấp / công nghệ chỉ chạy trên Windows / ghi tập tin máy chủ). Cổng mới không giả vờ làm được.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}
