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
    unlock: 'Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016).',
  },
  {
    id: 'or-apply',
    name: 'Đơn xin mổ + lịch mổ',
    endpoint: 'DB OR nội bộ — OpApplyDmnService / ORApplyInfoRepo (chỉ OR Web 5231 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint mổ vào OR.API 5331.',
  },
  {
    id: 'or-arrange',
    name: 'Sắp xếp ca mổ (phòng, ekip, gây mê)',
    endpoint: 'DB OR nội bộ — OpArrangementDmnService / ORArrangementRepo (chỉ OR Web 5231 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint sắp xếp vào OR.API 5331.',
  },
  {
    id: 'or-operation',
    name: 'Quản lý ca mổ (danh mục phẫu thuật)',
    endpoint: 'DB OR nội bộ — OROperationRepo / CommonDmnService (chỉ OR Web 5231 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint ca mổ vào OR.API 5331.',
  },
  {
    id: 'or-register',
    name: 'Đăng ký sau mổ',
    endpoint: 'DB OR nội bộ — OPRegisterDmnService (chỉ OR Web 5231 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint đăng ký vào OR.API 5331.',
  },
  {
    id: 'or-anesthesia',
    name: 'Gây mê',
    endpoint: 'DB OR nội bộ — CommonDmnService.GetAneslist (chỉ OR Web 5231 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint gây mê vào OR.API 5331.',
  },
  {
    id: 'or-room',
    name: 'Phòng mổ',
    endpoint: 'DB OR nội bộ — CommonDmnService.GetRoomlist (chỉ OR Web 5231 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint phòng mổ vào OR.API 5331.',
  },
  {
    id: 'or-staff',
    name: 'Nhân viên phòng mổ',
    endpoint: 'DB OR nội bộ — ORStaffRepo / CommonDmnService.GetStafflist (chỉ OR Web 5231 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint nhân viên vào OR.API 5331.',
  },
  {
    id: 'or-notch',
    name: 'Cấp bậc vết mổ',
    endpoint: 'DB OR nội bộ — CommonDmnService.GetNotchGradelist (chỉ OR Web 5231 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint cấp bậc vào OR.API 5331.',
  },
  {
    id: 'or-fee-report',
    name: 'Báo cáo phí mổ (Report Server)',
    endpoint: 'ReportServer.HOST + DB OR nội bộ (chỉ OR Web 5231 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại OR Web 5231 + Report Server, hoặc thêm endpoint báo cáo vào OR.API 5331.',
  },
  {
    id: 'or-report',
    name: 'Báo cáo đăng ký / thông báo mổ',
    endpoint: 'ReportServer.HOST + DB OR nội bộ (chỉ OR Web 5231 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại OR Web 5231 + Report Server, hoặc thêm endpoint báo cáo vào OR.API 5331.',
  },
  {
    id: 'or-charge-template',
    name: 'Mẫu phí mổ',
    endpoint: 'DB OR nội bộ — SysChargeItemDmnService (chỉ OR Web 5231 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint mẫu phí vào OR.API 5331.',
  },
  {
    id: 'or-patients',
    name: 'Danh sách bệnh nhân mổ',
    endpoint: 'POST api/ORPatient/ORPatList (OR.API 5331, [DefaultAuthorize] — cần token; GetToken từ chối cấp GETTOKEN_DISABLED)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Mở lại cấp token có kiểm tra credential thật cho OR.API (quyết bảo mật), hoặc thêm endpoint bệnh nhân mổ không cần token nội bộ.',
  },
  {
    id: 'or-basedata',
    name: 'Dữ liệu nền (chẩn đoán / phẫu thuật / nhân viên lưu động)',
    endpoint: 'DB OR nội bộ — SysDiagnosisRepo / OROperationRepo / ORStaffRepo (chỉ OR Web 5231 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint dữ liệu nền vào OR.API 5331.',
  },
  {
    id: 'or-api',
    name: 'OR.API — cấu hình hệ thống',
    endpoint: 'POST api/Default/Query (port 5331)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại OR.API 5331 (đang dừng theo lệnh RAM). Chỉ trả Sys_GlobalConfig, không phải dữ liệu mổ.',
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
      return 'Chưa kết nối được — chờ credential app nội bộ (BLOCKED-JWT)';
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
      return 'Dữ liệu này cần JWT của BaseAPI .NET. BFF không tự tạo token, không đoán credential — chờ user quyết nguồn credential app nội bộ và chạy lại AuthCenter.';
    case 'BLOCKED-NO-API':
      return 'Dữ liệu này nằm trong DB nội bộ mà chỉ OR Web .NET đọc trực tiếp được; hiện chưa có endpoint API nào cho portal mới gọi. BFF không ghi/đọc trực tiếp DB.';
    case 'HARD-BAN':
      return 'Bản .NET gốc cũng không làm được mục này (dữ liệu demo của vendor / công nghệ Windows-only). Portal mới không giả vờ làm được.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}
