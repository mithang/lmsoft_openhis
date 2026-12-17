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
    endpoint: 'Dữ liệu thật qua API',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter; nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.',
  },
  {
    id: 'orgs',
    name: 'Tổ chức',
    endpoint: 'Dữ liệu thật qua API',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter; nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.',
  },
  {
    id: 'departments',
    name: 'Khoa / Phòng',
    endpoint: 'Dữ liệu thật qua API',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter; nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.',
  },
  {
    id: 'users',
    name: 'Người dùng',
    endpoint: 'Dữ liệu thật qua API',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter; nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.',
  },
  {
    id: 'user-info',
    name: 'Thông tin người dùng (vai trò/khoa)',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter; nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.',
  },
  {
    id: 'mrqc-score',
    name: 'Điểm kiểm soát chất lượng',
    endpoint: 'API gốc',
    kind: 'BLOCKED-NO-DATA',
    unlock:
      'Endpoint chạy được (code 10000) nhưng Mr_Qc_Score zt=1 demo = 0 dòng → data=[] — DỪNG dot-83 (#86c), mở lại khi demo có điểm QC.',
  },
  {
    id: 'mrqc-full-preview',
    name: 'Xem trước toàn văn hồ sơ',
    endpoint: '(MRQC Web) — cây văn bản thật ở ho-so/xem-truoc, toàn văn/DCWriter chưa có API đọc',
    kind: 'BLOCKED-NO-API',
    unlock: 'Thêm API đọc toàn văn hồ sơ rồi mới nối xem trước toàn văn.',
  },
  {
    id: 'dcsoft',
    name: 'Trình soạn thảo DCSoft.Writer',
    endpoint: 'MedicalCenter/MoreHandleDCWriterServicePage',
    kind: 'HARD-BAN',
    unlock: 'Không mở được: DCSoft.Writer là ActiveX Windows/IE-only; bản .NET cũng trả lỗi tường minh.',
  },
];

/** Nhãn tiếng Việt cho từng loại chặn. */
export function blockKindLabel(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Chưa kết nối được — kiểm tra JWT dịch vụ/AuthCenter';
    case 'BLOCKED-NO-API':
      return 'Chưa có đường API — chờ chạy lại dịch vụ .NET hoặc thêm API';
    case 'BLOCKED-NO-DATA':
      return 'Chạy được nhưng demo chưa có dữ liệu thật để hiển thị';
    case 'HARD-BAN':
      return 'Không hỗ trợ trong phiên bản này';
  }
}

/** Câu giải thích ngắn cho một loại chặn (dùng ở trang shell). */
export function blockKindExplainer(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Dữ liệu này cần JWT BaseAPI token AuthCenter. JWT dịch vụ His.NextJS qua AuthCenter đã nối; nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_* — trang hiển thị trạng thái chặn thật thay vì số liệu giả.';
    case 'BLOCKED-NO-API':
      return 'Mục này chưa có API tương đương trong MRQC.API 5320 cho BFF gọi (bản gốc đọc DB trực tiếp trong MRQC Web .NET, đã shed). BFF không ghi/đọc trực tiếp DB, nên trang hiển thị trạng thái chặn thật thay vì số liệu giả.';
    case 'BLOCKED-NO-DATA':
      return 'Endpoint và xác thực đều chạy được, nhưng bảng dữ liệu demo đang rỗng nên API trả rỗng/không tìm thấy dữ liệu. Trang hiển thị trạng thái chặn thật thay vì số liệu giả; mở lại khi demo có dữ liệu thật (quyết user, không tự ghi dữ liệu giả).';
    case 'HARD-BAN':
      return 'Chức năng này bản .NET gốc cũng không làm được (giới hạn nhà cung cấp / Windows-only). Không giả vờ chạy được.';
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
    endpoint: 'API gốc',
    note: 'DONE — worklist ho-so thật qua Manage 8016 app-token.NextJS.',
  },
  {
    id: 'qc-score',
    name: 'Chấm điểm kiểm soát chất lượng',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    note: 'DONE — bọc bản gốc, đọc/ghi điểm thật.',
  },
  {
    id: 'qc-apply',
    name: 'Đơn xin bệnh án + phê duyệt',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    note: 'DONE — danh sách + phê duyệt đúng luồng gốc.',
  },
  {
    id: 'qc-items',
    name: 'Hạng mục kiểm soát chất lượng',
    endpoint: 'MRQC.API gốc',
    note: 'DONE — bảo trì hạng mục thật qua bản gốc.',
  },
  {
    id: 'qc-messages',
    name: 'Tin nhắn kiểm soát chất lượng',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    note: 'DONE — gửi tin, tin đã gửi, tin chờ xử lý ZK, envelope ứng dụng MRQC như gốc.',
  },
  {
    id: 'qc-inspection',
    name: 'Cận lâm sàng xét nghiệm/kiểm tra',
    endpoint: 'API gốc',
    note: 'DONE — trang can-lam-sang đọc thật qua Manage 8016.',
  },
  {
    id: 'drg-group',
    name: 'Nhóm DRG theo hồ sơ',
    endpoint: 'Dữ liệu thật qua API',
    note: 'DONE — chỉ mã nhóm mdc/adrg/drg + status/messages, không có tên DRG.',
  },
  {
    id: 'drg-group-list',
    name: 'Nhóm DRG hàng loạt',
    endpoint: 'Dữ liệu thật qua API',
    note: 'DONE — 2 hồ sơ kiểm chứng (01000 thật + 22058878 ví dụ vendor).',
  },
];

/** Tính năng ĐÃ DỪNG có chủ đích (không làm, ghi rõ lý do). */
export const STOPPED_INTEGRATIONS: CompletedIntegration[] = [
  {
    id: 'drg-group-xls',
    name: 'Nhóm DRG từ file Excel',
    endpoint: 'Dữ liệu thật qua API',
    note: 'DỪNG — cần file tải lên thật, chưa có.',
  },
];

export function findCompleted(id: string): CompletedIntegration | undefined {
  return COMPLETED_INTEGRATIONS.find((b) => b.id === id);
}

export function findStopped(id: string): CompletedIntegration | undefined {
  return STOPPED_INTEGRATIONS.find((b) => b.id === id);
}
