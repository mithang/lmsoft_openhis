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
    id: 'emr-template',
    name: 'Soạn/sửa nội dung mẫu bệnh án (trình soạn template DCSoft)',
    endpoint: 'EMR Web MedRecordTemplateController / TemplateDesignController — DCSoft DCWriter Windows-only; SaveTemplateContent không làm theo contract dot-145',
    kind: 'HARD-BAN',
    unlock: 'Không mở được: trình soạn mẫu dùng DCSoft DCWriter (ActiveX/COM Windows-only) và ghi file mẫu xuống đĩa máy chủ. Phân công quyền mẫu đã nối thật ở /mau-benh-an/cau-hinh; không sửa template gốc.',
  },
  {
    id: 'emr-dcsoft',
    name: 'Trình soạn bệnh án DCSoft DCWriter',
    endpoint: 'EMR Web HandleDCWriterServicePage / MoreHandleDCWriterServicePage + partial _DCSW.* — ActiveX/COM Windows-only',
    kind: 'HARD-BAN',
    unlock: 'Không mở được trên portal web hiện đại: DCWriter chỉ chạy trên Windows + IE/Edge-IE-mode. Editor web cơ bản ở /ghi-chep/soan-thao thay phần soạn văn bản với giới hạn đã ghi rõ (không trường cấu trúc/ký số DCWriter).',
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
      return 'Dữ liệu này nằm trong DB nội bộ mà chỉ EMR Web .NET đọc trực tiếp được; hiện chưa có endpoint API nào cho portal mới gọi. BFF không ghi/đọc trực tiếp DB.';
    case 'HARD-BAN':
      return 'Bản .NET gốc cũng không làm được mục này (dữ liệu demo của vendor / công nghệ Windows-only / ghi file máy chủ). Portal mới không giả vờ làm được.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}
