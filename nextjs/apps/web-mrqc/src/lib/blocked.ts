/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: ROUTE-INVENTORY.md. UI dùng các hàm thuần này để hiển thị lý do chặn
 * nhất quán; trạng thái LIVE (401 thật hay chưa) do BFF /api/connection-status
 * probe trực tiếp khi tải trang.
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
    unlock: 'Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016).',
  },
  {
    id: 'orgs',
    name: 'Tổ chức',
    endpoint: 'POST api/organize/OrgList',
    kind: 'BLOCKED-JWT',
    unlock: 'Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016).',
  },
  {
    id: 'departments',
    name: 'Khoa / Phòng',
    endpoint: 'POST api/organize/GetsysDepartList',
    kind: 'BLOCKED-JWT',
    unlock: 'Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016).',
  },
  {
    id: 'users',
    name: 'Người dùng',
    endpoint: 'POST api/sysuser/GetSysUserPage',
    kind: 'BLOCKED-JWT',
    unlock: 'Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016).',
  },
  {
    id: 'user-info',
    name: 'Thông tin người dùng (vai trò/khoa)',
    endpoint: 'POST api/login/GetUserInfo + BuildLoginStatusOpr',
    kind: 'BLOCKED-JWT',
    unlock: 'Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016).',
  },
  {
    id: 'qc-patients',
    name: 'Danh sách hồ sơ chờ kiểm soát chất lượng',
    endpoint: 'Central api/MedicalBl/MedicalCenterPatInfo (qua MRQC Web 5220)',
    kind: 'BLOCKED-JWT',
    unlock: 'Cần token AuthCenter (8015/8016 đang dừng) + quyết credential app nội bộ.',
  },
  {
    id: 'qc-score',
    name: 'Chấm điểm kiểm soát chất lượng',
    endpoint: 'DB MRQC nội bộ (QcBlzkDmnService — chỉ MRQC Web 5220 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại MRQC Web 5220 (quyết RAM/shed) hoặc thêm endpoint QC vào MRQC.API 5320.',
  },
  {
    id: 'qc-apply',
    name: 'Đơn xin bệnh án + phê duyệt',
    endpoint: 'DB MRQC nội bộ + central api/MedicalApplyHandle/ModifyApplyApprove',
    kind: 'BLOCKED-NO-API',
    unlock: 'Danh sách: chạy lại MRQC Web 5220 hoặc thêm endpoint MRQC.API; phê duyệt thêm cần JWT.',
  },
  {
    id: 'qc-items',
    name: 'Hạng mục kiểm soát chất lượng',
    endpoint: 'DB MRQC nội bộ (QcItemData) + central api/MedicalBl/MedicalbllxTreeRecord',
    kind: 'BLOCKED-NO-API',
    unlock: 'Danh sách local: chạy lại MRQC Web 5220 hoặc thêm endpoint MRQC.API; cây loại mẫu thêm cần JWT.',
  },
  {
    id: 'qc-messages',
    name: 'Tin nhắn kiểm soát chất lượng',
    endpoint: 'Central api/MsgQueue/* (qua MRQC Web 5220)',
    kind: 'BLOCKED-JWT',
    unlock: 'Cần token AuthCenter (8015/8016 đang dừng) + quyết credential app nội bộ.',
  },
  {
    id: 'mrqc-api',
    name: 'MRQC.API — cấu hình hệ thống',
    endpoint: 'POST api/Default/Query (port 5320)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại MRQC.API 5320 (đang dừng theo lệnh RAM) + token MRQC.API.',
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
      return 'Chưa kết nối được — chờ credential app nội bộ (BLOCKED-JWT)';
    case 'BLOCKED-NO-API':
      return 'Chưa có đường API — chờ chạy lại dịch vụ .NET hoặc thêm endpoint (BLOCKED-NO-API)';
    case 'HARD-BAN':
      return 'Không hỗ trợ trong phiên bản này (HARD-BAN)';
  }
}

/** Câu giải thích ngắn cho một loại chặn (dùng ở trang shell). */
export function blockKindExplainer(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Dữ liệu này cần JWT BaseAPI / token AuthCenter. AuthCenter đang dừng và credential app nội bộ đang chờ user quyết — BFF không tự tạo token, không đoán credential, nên trang hiển thị trạng thái chặn thật thay vì số liệu giả.';
    case 'BLOCKED-NO-API':
      return 'Dữ liệu nằm trong DB MRQC nội bộ, chỉ cổng .NET MRQC Web 5220 (đang dừng) mới đọc được và MRQC.API 5320 chưa có endpoint cho nó. BFF không ghi/đọc trực tiếp DB, nên trang hiển thị trạng thái chặn thật thay vì số liệu giả.';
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
    id: 'drg-group',
    name: 'Nhóm DRG theo hồ sơ',
    endpoint: 'POST api/DRGGrouper/DrgGroupByMedRecord',
    note: 'DONE dot-86 #90 — chỉ mã nhóm mdc/adrg/drg + status/messages, không có tên DRG.',
  },
  {
    id: 'drg-group-list',
    name: 'Nhóm DRG hàng loạt',
    endpoint: 'POST api/DRGGrouper/DrgGroupByMedRecordList',
    note: 'DONE dot-86 #90 — 2 hồ sơ kiểm chứng (01000 thật + 22058878 ví dụ vendor).',
  },
];

/** Tính năng ĐÃ DỪNG có chủ đích (không làm, ghi rõ lý do). */
export const STOPPED_INTEGRATIONS: CompletedIntegration[] = [
  {
    id: 'drg-group-xls',
    name: 'Nhóm DRG từ file Excel',
    endpoint: 'POST api/DRGGrouper/DrgGroupByXls',
    note: 'DỪNG dot-86 #90 — cần file upload thật, chưa có.',
  },
];

export function findCompleted(id: string): CompletedIntegration | undefined {
  return COMPLETED_INTEGRATIONS.find((b) => b.id === id);
}

export function findStopped(id: string): CompletedIntegration | undefined {
  return STOPPED_INTEGRATIONS.find((b) => b.id === id);
}
