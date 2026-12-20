/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: ROUTE-INVENTORY.md. UI dùng các hàm thuần này để hiển thị lý do chặn
 * nhất quán; trạng thái LIVE (401 thật hay chưa) do BFF /api/connection-status
 * probe trực tiếp khi tải trang.
 *
 * Cập nhật dot-2008: prune entry ma menu/orgs/departments/users/user-info +
 * cis-* BLOCKED-NO-API mà unlock tự ghi đã nối dữ liệu thật (workspace dot-148/
 * ghi dot-149/JWT dot-160) — catalog chỉ còn HARD-BAN thật; probe
 * connection-status dùng FALLBACK_UNLOCK khi lỗi (như Sett dot-2002).
 * Cập nhật dot-161: phần lớn mục dưới đây ĐÃ nối dữ liệu thật — workspace
 * dot-148 (CIS.API Invoke → domain gốc), ghi dot-149, JWT dịch vụ His.NextJS
 * dot-160; danh mục giữ id/kind lịch sử + chữ đã sửa đúng sự thật. Chặn thật
 * còn lại: 5 action CIS gọi Sett.API qua SiteSettAPIHelper (SelectNotYetTreateList,
 * CallNumber, GetPatList, SaveMedicalRecord/pullHistoryMRApi, SyncSettRpDetail)
 * — token Sett.API chờ quyết F-API-01 (panel F-API-01 giữ ở trang chủ /
 * hàng đợi; stub BFF sett-query 503 không caller đã gỡ dot-2001, không có
 * entry cis-sett trong bảng này); mẫu in Report Server (in-an); WordsController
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


export const BLOCKED_INTEGRATIONS: BlockedIntegration[] = [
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
