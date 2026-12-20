/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: ROUTE-INVENTORY.md. UI dùng các hàm thuần này để hiển thị lý do chặn
 * nhất quán; trạng thái LIVE (401 thật hay chưa) do BFF /api/connection-status
 * probe trực tiếp khi tải trang.
 *
 * Cập nhật dot-161: phần lớn mục dưới đây ĐÃ nối dữ liệu thật — workspace
 * dot-148 (CIS.API Invoke → domain gốc), ghi dot-149, JWT dịch vụ His.NextJS
 * dot-160; danh mục giữ id/kind lịch sử + chữ đã sửa đúng sự thật. Chặn thật
 * còn lại: 5 action CIS gọi Sett.API qua SiteSettAPIHelper (SelectNotYetTreateList,
 * CallNumber, GetPatList, SaveMedicalRecord/pullHistoryMRApi, SyncSettRpDetail)
 * — token Sett.API chờ quyết F-API-01; mẫu in Report Server (in-an); WordsController
 * gốc rỗng (tu-vung-bac-si); đăng ký trực tiếp chờ ghi #1/#138 (dang-ky-kham).
 * Deferred (không tự quyết): tên menu CIS trong Sys_Module chưa có dấu;
 * PatientBasic.cshtml :883/:885 địa chỉ mặc định là file của Sett.Web, không
 * phải CIS (ghi đúng chỗ, không sửa ở đây); GetBllxList / BlysRepo.GetYsTree
 * (bỏ qua OrganizeId) là code EMR, không phải CIS; cột BedNo còn thiếu
 * (WardMaintenance) — xem ROUTE-INVENTORY.md §6.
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

const JWT_UNLOCK = 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.';
const NOAPI_UNLOCK = 'Đã nối dữ liệu thật qua API gốc tới nghiệp vụ gốc; xem khu làm việc ở từng trang.';
const SETT_UNLOCK = 'Cần mã truy cập hệ thống viện phí (quyết F-API-01 đang chờ người dùng) và hệ thống viện phí đang chạy.';

export const BLOCKED_INTEGRATIONS: BlockedIntegration[] = [
  { id: 'menu', name: 'Menu theo vai trò', endpoint: 'Dữ liệu thật qua API', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'orgs', name: 'Tổ chức', endpoint: 'Dữ liệu thật qua API', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'departments', name: 'Khoa / Phòng', endpoint: 'Dữ liệu thật qua API', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'users', name: 'Người dùng', endpoint: 'Dữ liệu thật qua API', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'user-info', name: 'Thông tin người dùng (vai trò/khoa)', endpoint: 'Dữ liệu gốc của cổng tương ứng', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'cis-register', name: 'Đăng ký khám / đặt lịch hẹn', endpoint: 'Dữ liệu gốc của cổng tương ứng', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-patients', name: 'Danh sách bệnh nhân ngoại trú', endpoint: 'Dữ liệu gốc của cổng tương ứng', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-encounter', name: 'Khám bệnh (bệnh án ngoại trú)', endpoint: 'Nghiệp vụ gốc CIS (đã nối khu làm việc qua API gốc)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-prescription', name: 'Đơn thuốc / đơn điện tử', endpoint: 'Dữ liệu gốc của cổng tương ứng', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-advice', name: 'Chỉ định / y lệnh', endpoint: 'Dữ liệu gốc của cổng tương ứng', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-infusion', name: 'Truyền dịch / tiêm', endpoint: 'Dữ liệu gốc của cổng tương ứng', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-inpatient', name: 'Nội trú (nhập viện / sinh hiệu / thực hiện y lệnh)', endpoint: 'Dữ liệu gốc của cổng tương ứng', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-orders', name: 'Duyệt y lệnh / thử phản ứng / dị ứng', endpoint: 'Dữ liệu gốc của cổng tương ứng', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-queue', name: 'Hàng đợi phòng khám', endpoint: 'Dữ liệu gốc của cổng tương ứng', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-sett', name: 'Tra cứu chờ khám / gọi số / ký bệnh án qua hệ thống viện phí', endpoint: 'Dữ liệu gốc của cổng tương ứng', kind: 'BLOCKED-JWT', unlock: SETT_UNLOCK },
  { id: 'cis-report', name: 'Báo cáo khám chữa bệnh', endpoint: 'Dữ liệu gốc của cổng tương ứng', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-template', name: 'Mẫu bệnh án / mẫu đơn / mẫu chỉ định', endpoint: 'Hệ thống CIS gốc (đã nối khu làm việc qua API gốc)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-system', name: 'Quản trị hệ thống (người dùng / vai trò / khoa)', endpoint: 'Dữ liệu gốc của cổng tương ứng', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-stock', name: 'Kho khoa / vật tư khoa / giường', endpoint: 'Dữ liệu gốc của cổng tương ứng', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'cis-api', name: 'API gốc — dữ liệu khám qua API', endpoint: 'Dữ liệu gốc của cổng tương ứng', kind: 'BLOCKED-NO-API', unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.' },
  { id: 'cis-default', name: 'Trang mặc định', endpoint: 'Trang mặc định của hệ thống khám chữa bệnh gốc chỉ có ảnh nền, không có nội dung', kind: 'HARD-BAN', unlock: 'Không mở: bản gốc cũng là trang trống, không có nội dung để chuyển đổi.' },
  { id: 'cis-unique', name: 'Mã duy nhất', endpoint: 'Hệ thống CIS gốc — ghi trực tiếp vào cơ sở dữ liệu để sinh mã', kind: 'HARD-BAN', unlock: 'Không mở: không bao giờ gọi như kiểm tra, giống Base Web.' },
];

/** Nhãn tiếng Việt cho từng loại chặn. */
export function blockKindLabel(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Chưa kết nối được — kiểm tra mã truy cập dịch vụ.';
    case 'BLOCKED-NO-API':
      return 'Chưa nối dữ liệu thật cho mục này';
    case 'HARD-BAN':
      return 'Không hỗ trợ trong phiên bản này';
  }
}

/** Giải thích ngắn gọn cho từng loại chặn (hiển thị kèm panel). */
export function blockKindExplainer(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Dữ liệu này cần mã truy cập hệ thống gốc hoặc mã truy cập hệ thống viện phí. Cổng mới không tự tạo mã truy cập — mã truy cập dịch vụ đã nối; riêng mã truy cập hệ thống viện phí còn chờ quyết F-API-01.';
    case 'BLOCKED-NO-API':
      return 'Mục này chưa có đường dữ liệu thật trong cổng mới (lý do cụ thể ở Nguồn dữ liệu gốc Mở khóa bằng bên dưới). Cổng mới không ghi/đọc trực tiếp cơ sở dữ liệu; phần đã nối đi qua API gốc tới nghiệp vụ gốc hoặc mã truy cập dịch vụ.';
    case 'HARD-BAN':
      return 'Hệ thống gốc cũng không làm được mục này (trang trống của nhà cung cấp / ghi trực tiếp vào cơ sở dữ liệu). Cổng mới không giả vờ làm được.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  // dot-1607: id đệm trim trước tra bảng tĩnh.
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id.trim());
}
