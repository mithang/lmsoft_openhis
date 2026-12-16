/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: ROUTE-INVENTORY.md. UI dùng các hàm thuần này để hiển thị lý do chặn
 * nhất quán; trạng thái LIVE (401 thật hay chưa) do BFF /api/connection-status
 * probe trực tiếp khi tải trang.
 * dot-162: module (GetMenuList), nhật ký (ssoadmin GetSysLogGridJson) và
 * vai trò chỉ-đọc (GetRoleGridJson) đã nối thật; cấu hình MRMS.API
 * SysConfig đã nối dot-160 nên gỡ mrms-api khỏi blocked.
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
    id: 'mrms-mainrecord',
    name: 'Trang đầu bệnh án — danh sách + chi tiết + lưu trữ',
    endpoint: 'DB MRMS nội bộ (MainRecordDmnService / MrbasyRepo — chỉ MRMS Web 5232 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint hồ sơ vào MRMS.API 5332.',
  },
  {
    id: 'mrms-receive',
    name: 'Ký nhận / mượn-trả hồ sơ + cây văn bản bệnh án',
    endpoint: 'DB MRMS nội bộ (RecordDmnService / EMRDmnService — chỉ MRMS Web 5232 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint nhận hồ sơ vào MRMS.API 5332.',
  },
  {
    id: 'mrms-dict',
    name: 'Danh mục hồ sơ — khoa, phí, chi tiết phí, liên kết phí',
    endpoint: 'DB MRMS nội bộ (MrDept/MrFee/MrFeeItem/MrFeeRel domain service — chỉ MRMS Web 5232 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint danh mục vào MRMS.API 5332.',
  },
  {
    id: 'mrms-report-server',
    name: 'Báo cáo thống kê — sổ tử vong, bệnh tật, nội trú, phẫu thuật, lịch sử',
    endpoint: 'Report server ngoài (ReportUrl + ReportServer.HOST, nhúng iframe theo tempCode) — chưa có cấu hình trong Next.js',
    kind: 'BLOCKED-NO-API',
    unlock: 'Cấu hình ReportUrl/ReportServer.HOST + orgId cho portal Next.js, hoặc thêm endpoint báo cáo vào MRMS.API 5332.',
  },
  {
    id: 'mrms-common',
    name: 'Danh mục dùng chung — chẩn đoán, phẫu thuật, gây mê, khoa, đối tượng BN',
    endpoint: 'DB MRMS/Base nội bộ (CommonDmnService / SysDiagnosisRepo — chỉ MRMS Web 5232 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint danh mục chung vào MRMS.API 5332.',
  },
  {
    id: 'mrms-history',
    name: 'Lịch sử bệnh nhân (nội trú / ngoại trú / phẫu thuật)',
    endpoint: 'DB MRMS nội bộ (PatientHistoryDmnService / MrbasyRepo — chỉ MRMS Web 5232 đọc được)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint lịch sử vào MRMS.API 5332.',
  },
  {
    id: 'mrms-export',
    name: 'Xuất bảng trang đầu bệnh án (CSV)',
    endpoint: 'MRHomePage/MainRecord/MedicalRecordExportQuery — GHI FILE CSV XUỐNG ĐĨA MÁY CHỦ (usp_sync_basy_Exportscv*)',
    kind: 'HARD-BAN',
    unlock: 'Không mở được bằng probe: action gốc ghi file CSV (tên file cứng tên bệnh viện cũ) xuống đĩa máy chủ mỗi lần gọi — cấm gọi để kiểm tra. Chỉ làm lại thành xuất file tải về có xác nhận khi có luồng xuất an toàn.',
  },
  {
    id: 'dcsoft',
    name: 'Trình soạn thảo DCSoft.Writer',
    endpoint: 'RecordManage/Record/HandleDCWriterServicePage',
    kind: 'HARD-BAN',
    unlock: 'Không mở được: DCSoft.Writer là ActiveX Windows/IE-only; bản .NET cũng trả lỗi tường minh.',
  },
  {
    id: 'home-default',
    name: 'Trang chủ demo (biểu đồ ngẫu nhiên)',
    endpoint: 'Home/Default — biểu đồ Chart.js với dữ liệu random (randomScalingFactor)',
    kind: 'HARD-BAN',
    unlock: 'Không mở: gốc là trang demo, số liệu sinh ngẫu nhiên mỗi lần tải, không có dữ liệu máy chủ. Dashboard mới chỉ đếm dữ liệu thật.',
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

/** Câu giải thích ngắn cho một loại chặn (dùng ở trang shell). */
export function blockKindExplainer(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Dữ liệu này cần JWT BaseAPI / token AuthCenter. AuthCenter đang dừng và credential app nội bộ đang chờ user quyết — BFF không tự tạo token, không đoán credential, nên trang hiển thị trạng thái chặn thật thay vì số liệu giả.';
    case 'BLOCKED-NO-API':
      return 'Dữ liệu nằm trong DB MRMS nội bộ, chỉ cổng .NET MRMS Web 5232 (đang dừng) mới đọc được và MRMS.API 5332 chưa có endpoint cho nó. BFF không ghi/đọc trực tiếp DB, nên trang hiển thị trạng thái chặn thật thay vì số liệu giả.';
    case 'HARD-BAN':
      return 'Chức năng này bản .NET gốc cũng không làm được an toàn (ghi file xuống đĩa máy chủ / giới hạn nhà cung cấp / Windows-only), hoặc là trang demo với số liệu ngẫu nhiên. Không giả vờ chạy được.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}
