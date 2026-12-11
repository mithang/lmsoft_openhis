/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: ROUTE-INVENTORY.md. UI dùng các hàm thuần này để hiển thị lý do chặn
 * nhất quán; trạng thái LIVE (401 thật hay chưa) do BFF /api/connection-status
 * probe trực tiếp khi tải trang.
 *
 * Phân loại theo nơi đọc dữ liệu thật trong code EMR Web .NET:
 * - BLOCKED-JWT: dữ liệu qua BaseAPI 7001, cần JWT (menu/tổ chức/khoa/người
 *   dùng/thông tin người dùng; UALogin nhận phiên SSO).
 * - BLOCKED-NO-API: dữ liệu qua domain service/repo của EMR Web 5235 đọc thẳng
 *   DB Newtouch_EMR — không có endpoint API nào cho BFF gọi; EMR.API 5335 chỉ
 *   có BljghDataDealwith (HARD-BAN vì SQLi) và Default/Query (cấu hình).
 * - HARD-BAN: Home/Default (biểu đồ random vendor), GetNewFieldUniqueValue
 *   (ghi live DB), Blys/toCS (ghi file xuống đĩa máy chủ), toàn bộ template
 *   bệnh án + DCSoft DCWriter (Windows-only).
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
    id: 'emr-patients',
    name: 'Danh sách bệnh nhân / bệnh án',
    endpoint: 'DB EMR nội bộ — PatInfoDmnService / MRHomePage (chỉ EMR Web 5235 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại EMR Web 5235 (quyết RAM/shed) hoặc thêm endpoint bệnh nhân/bệnh án vào EMR.API 5335.',
  },
  {
    id: 'emr-homepage',
    name: 'Trang bìa bệnh án (thông tin, chẩn đoán, phẫu thuật, phí)',
    endpoint: 'DB EMR nội bộ — MRHomePageDmnService / BasyRepo (chỉ EMR Web 5235 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại EMR Web 5235 (quyết RAM/shed) hoặc thêm endpoint trang bìa vào EMR.API 5335.',
  },
  {
    id: 'emr-record',
    name: 'Ghi chép lâm sàng (soạn, xem trước, in, gộp bệnh án)',
    endpoint: 'DB EMR nội bộ — MedicalRecordDmnService (chỉ EMR Web 5235 đọc được); trình soạn DCSoft DCWriter Windows-only',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại EMR Web 5235 (quyết RAM/shed) hoặc thêm endpoint ghi chép vào EMR.API 5335; trình soạn DCSoft cần quyết thay thế.',
  },
  {
    id: 'emr-structure',
    name: 'Cấu trúc bệnh án (cây yếu tố / bảng cấu trúc)',
    endpoint: 'DB EMR nội bộ — BljghDmnService (chỉ EMR Web 5235 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại EMR Web 5235 (quyết RAM/shed) hoặc thêm endpoint cấu trúc bệnh án vào EMR.API 5335.',
  },
  {
    id: 'emr-nursing',
    name: 'Hồ sơ điều dưỡng (theo dõi, sau mổ, vào/ra)',
    endpoint: 'DB EMR nội bộ — NursingRecordDmnService (chỉ EMR Web 5235 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại EMR Web 5235 (quyết RAM/shed) hoặc thêm endpoint điều dưỡng vào EMR.API 5335.',
  },
  {
    id: 'emr-orders',
    name: 'Y lệnh + kết quả LIS/PACS',
    endpoint: 'DB EMR nội bộ — MedicalRecordDmnService.GetLisSqdh*/GetPacsSqdh* + YzPreView (chỉ EMR Web 5235 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại EMR Web 5235 (quyết RAM/shed) hoặc thêm endpoint y lệnh/kết quả vào EMR.API 5335.',
  },
  {
    id: 'emr-mgmt',
    name: 'Quản lý bệnh án (danh mục, hiệu lực, chẩn đoán)',
    endpoint: 'DB EMR nội bộ — BlctglDmnService (chỉ EMR Web 5235 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại EMR Web 5235 (quyết RAM/shed) hoặc thêm endpoint quản lý bệnh án vào EMR.API 5335.',
  },
  {
    id: 'emr-rules',
    name: 'Quy tắc bệnh án',
    endpoint: 'DB EMR nội bộ — MedicalRules (chỉ EMR Web 5235 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại EMR Web 5235 (quyết RAM/shed) hoặc thêm endpoint quy tắc vào EMR.API 5335.',
  },
  {
    id: 'emr-outpatient',
    name: 'Bệnh án ngoại trú',
    endpoint: 'DB EMR nội bộ — Outpatient (chỉ EMR Web 5235 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại EMR Web 5235 (quyết RAM/shed) hoặc thêm endpoint ngoại trú vào EMR.API 5335.',
  },
  {
    id: 'emr-report',
    name: 'Báo cáo bệnh án (BASY)',
    endpoint: 'DB EMR nội bộ — Report/BasyReport (chỉ EMR Web 5235 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại EMR Web 5235 (quyết RAM/shed) hoặc thêm endpoint báo cáo vào EMR.API 5335.',
  },
  {
    id: 'emr-basedata',
    name: 'Dữ liệu nền (loại bệnh án, bác sĩ, chẩn đoán, phẫu thuật)',
    endpoint: 'DB EMR nội bộ — CommonDmnService / BlysDmnService (chỉ EMR Web 5235 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại EMR Web 5235 (quyết RAM/shed) hoặc thêm endpoint dữ liệu nền vào EMR.API 5335.',
  },
  {
    id: 'emr-config',
    name: 'Cấu hình hệ thống EMR',
    endpoint: 'DB EMR nội bộ — Sys_Config trong Newtouch_EMR (chỉ EMR Web 5235 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại EMR Web 5235 (quyết RAM/shed) hoặc thêm endpoint cấu hình vào EMR.API 5335.',
  },
  {
    id: 'emr-staff',
    name: 'Nhân viên (chọn nhân viên ký bệnh án)',
    endpoint: 'DB EMR nội bộ — SysStaff (chỉ EMR Web 5235 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại EMR Web 5235 (quyết RAM/shed) hoặc thêm endpoint nhân viên vào EMR.API 5335.',
  },
  {
    id: 'emr-log',
    name: 'Nhật ký hệ thống EMR',
    endpoint: 'DB EMR nội bộ — SysLog (chỉ EMR Web 5235 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại EMR Web 5235 (quyết RAM/shed) hoặc thêm endpoint nhật ký vào EMR.API 5335.',
  },
  {
    id: 'emr-api',
    name: 'EMR.API — cấu hình hệ thống',
    endpoint: 'POST api/Default/Query (port 5335)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại EMR.API 5335 (đang dừng theo lệnh RAM). Chỉ trả Sys_Config, không phải dữ liệu bệnh án.',
  },
  {
    id: 'emr-template',
    name: 'Mẫu bệnh án (trình soạn template DCSoft)',
    endpoint: 'EMR Web MedRecordTemplateController / TemplateDesignController — DCSoft DCWriter Windows-only',
    kind: 'HARD-BAN',
    unlock: 'Không mở được: 8 template items là HARD-BAN (LOOP-1000); trình soạn mẫu dùng DCSoft DCWriter (ActiveX/COM Windows-only) và ghi file mẫu xuống đĩa máy chủ.',
  },
  {
    id: 'emr-dcsoft',
    name: 'Trình soạn bệnh án DCSoft DCWriter',
    endpoint: 'EMR Web HandleDCWriterServicePage / MoreHandleDCWriterServicePage + partial _DCSW.* — ActiveX/COM Windows-only',
    kind: 'HARD-BAN',
    unlock: 'Không mở được trên portal web hiện đại: DCWriter chỉ chạy trên Windows + IE/Edge-IE-mode. Cần quyết thay thế trình soạn văn bản bệnh án.',
  },
  {
    id: 'emr-default',
    name: 'Dashboard mẫu của vendor (Home/Default)',
    endpoint: 'EMR Web Views/Home/Default.cshtml — biểu đồ Chart.js sinh số ngẫu nhiên mỗi lần tải',
    kind: 'HARD-BAN',
    unlock: 'Không mở được: số liệu là placeholder của chính vendor trong bản gốc — không copy số demo sang portal mới.',
  },
  {
    id: 'emr-tocs',
    name: 'Tạo mô tả nguồn dữ liệu (Blys/toCS)',
    endpoint: 'EMR Web Blys/toCS — ghi file DataSourceDescriptor.xml xuống đĩa máy chủ mỗi lần gọi',
    kind: 'HARD-BAN',
    unlock: 'Không mở được: endpoint ghi file xuống đĩa máy chủ — không gọi dưới bất kỳ hình thức nào.',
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
      return 'Dữ liệu này nằm trong DB nội bộ mà chỉ EMR Web .NET đọc trực tiếp được; hiện chưa có endpoint API nào cho portal mới gọi. BFF không ghi/đọc trực tiếp DB.';
    case 'HARD-BAN':
      return 'Bản .NET gốc cũng không làm được mục này (dữ liệu demo của vendor / công nghệ Windows-only / ghi file máy chủ). Portal mới không giả vờ làm được.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}
