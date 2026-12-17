/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: ROUTE-INVENTORY.md. UI dùng các hàm thuần này để hiển thị lý do chặn
 * nhất quán; trạng thái LIVE (401 thật hay chưa) do BFF /api/connection-status
 * probe trực tiếp khi tải trang.
 *
 * Điểm khác Base Web (đợt 2 — ĐỪNG NHẦM 2 PORTAL):
 * - Base HOSP là project RIÊNG (Newtouch.HIS.Base.HOSP.Web, port .NET 5233,
 *   AppId newtouch.base.web); Base Web là Newtouch.HIS.Base.Web (5238,
 *   AppId BASE.BASE, menu TĨNH hardcode 3 nhóm).
 * - Menu HOSP là ĐỘNG, lấy theo vai trò qua
 *   ClientsData/GetClientsDataJson → SysModuleDmnService.GetMenuListByTopOrg
 *   (đọc Sys_Module của Base DB, 53 zt=1, 44 nodes — khác 9 portal còn lại
 *   dùng UnionDb; có fallback re-resolve RoleIdList trên chính Base DB,
 *   xem ClientsDataController.cs:121-146). Kể cả khi mở khóa JWT, menu vẫn
 *   cần BuildLoginStatusOpr để có OrganizeId + RoleIdList đầy đủ.
 * - Toàn bộ dữ liệu danh mục (60 class controller) đọc repository/domain
 *   service TRỰC TIẾP trong Base HOSP .NET 5233 — không có endpoint BaseAPI
 *   tương đương cho BFF gọi (BLOCKED-NO-API). HOSP.API 5333 có 9 controller
 *   nhưng các endpoint nghiệp vụ đều [DefaultAuthorize] (token HOSP.API qua
 *   GetToken — cần app đã đăng ký + credential, cùng họ blocker JWT).
 *   Ngoại lệ dot-77: `MedicineSupplier/Query` đã MỞ bằng token GUID qua
 *   `Auth/GetToken` + tài khoản dịch vụ `svc-nextjs` (GetToken kiểm tra
 *   credential thật qua BaseAPI CheckPwd, KHÔNG qua `Authorized()`/
 *   `xt_accessregistor` — chỉ `GetTokenbyProxy` mới dùng `Authorized()`).
 * - NGOẠI LỆ ĐÃ MỞ (dot-78): phần ĐỌC của sơ đồ giường — khu bệnh
 *   (GetsysPatiAreaList) + quan hệ khoa–khu (GetsysWardDeptRelation) qua
 *   BaseAPI bằng app-token AuthCenter (His.NextJS → HIS.BaseAPI), BN nội trú
 *   + giường đang dùng qua Sett.API InHosPatientQuery (tokenless). Phần GHI
 *   giường (chuyển/đặt/khóa, `Ward/UpdateBedOccupy`) vẫn chặn, chờ quyết #1
 *   (mục `ward-bed-write` dưới đây). KHÔNG có endpoint đọc trạng thái giường
 *   / tổng số giường — xem ROUTE-INVENTORY.md §2.
 * - NGOẠI LỆ ĐÃ MỞ (dot-81): phần ĐỌC danh mục thuốc / nhóm thu phí / hạng mục
 *   thu phí / vật tư qua WebAPI.Manage 8016 `BaseData/*` bằng app-token
 *   AuthCenter (AppId `PDS` → `API.Manage`, tái dùng tạm vì `His.NextJS`
 *   chưa có friend-relation tới `API.Manage` — phương án đúng lâu dài là cấp
 *   friend-relation, quyết admin/vendor, KHÔNG tự ghi DB). Phần GHI
 *   (thêm/sửa/xóa thuốc, hạng mục, vật tư) vẫn chặn, chờ quyết #1.
 *   KHÔNG dùng HOSP.API `Medicine/Get`, `MedicineFormulation/Get`,
 *   `ChargeCategory/Get` (scaffold hardcode "value1"/"value2", không đọc DB).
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

const JWT_UNLOCK =
  'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực.';
const NO_API_UNLOCK =
  'Dữ liệu nằm trong cơ sở dữ liệu qua kho dữ liệu/dịch vụ nghiệp vụ của hệ thống Base HOSP gốc, chưa có điểm cuối API cho cổng mới. Cần thêm điểm cuối API (BaseAPI hoặc API gốc) hoặc giữ trang này ở hệ thống gốc.';

export const BLOCKED_INTEGRATIONS: BlockedIntegration[] = [
  {
    id: 'menu',
    name: 'Menu theo vai trò',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    kind: 'BLOCKED-JWT',
    unlock: 'Đã nối mã truy cập dịch vụ; nếu vẫn lỗi, kiểm tra hệ thống xác thực. Lưu ý: menu HOSP là menu động theo vai trò (khác menu cố định của Base Web); kể cả khi mở khóa, máy chủ vẫn cần trạng thái đăng nhập để có tổ chức + danh sách vai trò.',
  },
  {
    id: 'reg-apps',
    name: 'Ứng dụng đã đăng ký',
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
    unlock: JWT_UNLOCK,
  },
  {
    id: 'sso-adopt',
    name: 'Nhận phiên SSO gốc về cổng mới (đăng nhập một lần)',
    endpoint: 'Đăng nhập một lần qua SSO',
    kind: 'BLOCKED-JWT',
    unlock:
      'Đăng nhập một lần đã chạy thật 11/11 cổng: đăng nhập SSO một lần, vào cổng đã có phiên. Mục này giữ để ghi lịch sử chặn cũ.',
  },
  {
    id: 'hosp-api-notice',
    name: 'Thông báo qua API gốc',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    kind: 'BLOCKED-JWT',
    unlock:
      'Cần mã truy cập API gốc bằng tài khoản dịch vụ (kiểm tra thông tin đăng nhập thật qua hệ thống gốc).',
  },
  {
    id: 'clients-data',
    name: 'Dữ liệu dùng chung phía trình duyệt (từ điển + menu theo vai trò)',
    endpoint: 'Hệ thống Base HOSP gốc',
    kind: 'BLOCKED-NO-API',
    unlock: NO_API_UNLOCK,
  },
  {
    id: 'master-data',
    name: 'Dữ liệu danh mục quản trị (60 class controller: tổ chức, khoa/phòng, nhân viên, vai trò/quyền, thuốc, thanh toán, phục hồi, sản phẩm...)',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    kind: 'BLOCKED-NO-API',
    unlock: `${NO_API_UNLOCK} Ngoại lệ đã mở: phần ĐỌC danh mục thuốc / nhóm thu phí / hạng mục thu phí / vật tư qua API gốc; phần GHI của các danh mục này vẫn chặn, chờ quyết.`,
  },
  {
    id: 'unique-value',
    name: 'Sinh giá trị duy nhất cho trường nghiệp vụ',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    kind: 'HARD-BAN',
    unlock:
      'Không mở được: thao tác này GHI vào cơ sở dữ liệu Sett thật (sinh số chứng từ) nên KHÔNG BAO GIỜ được gọi để kiểm tra đọc. Chỉ dùng trong luồng ghi thật khi đã có điểm cuối ghi chính thức.',
  },
  {
    id: 'authcode',
    name: 'Mã xác minh đăng nhập',
    endpoint: 'Đăng nhập hệ thống gốc',
    kind: 'HARD-BAN',
    unlock:
      'Không mở được: mã xác thực đang TẮT ở cấu hình hệ thống Base HOSP và hệ thống gốc trả 404 khi tắt; không bật lại mã xác thực trong cổng mới.',
  },
  {
    id: 'ward-bed-write',
    name: 'Ghi giường bệnh (chuyển / đặt / khóa giường)',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    kind: 'BLOCKED-NO-API',
    unlock:
      'Phần ĐỌC của sơ đồ giường đã mở (khu bệnh + quan hệ khoa–khu qua BaseAPI, bệnh nhân nội trú qua Sett.API). Phần GHI vẫn chặn: chuyển/đặt/khóa giường là ghi, cần quyết mở khóa ghi riêng; điểm cuối ghi giường chưa được gọi. KHÔNG có điểm cuối đọc trạng thái giường / tổng số giường nên giao diện không hiện tổng số.',
  },
  {
    id: 'yibao-upload',
    name: 'Tải dữ liệu lên BHYT',
    endpoint: 'Dữ liệu gốc của cổng tương ứng',
    kind: 'HARD-BAN',
    unlock:
      'Không mở được: thao tác này GỌI API BHYT bên ngoài (ghi dữ liệu bảo hiểm thật) nên KHÔNG BAO GIỜ được gọi như kiểm tra trực tiếp đọc. Chỉ dùng trong luồng tải BHYT thật khi đã có điểm cuối API chính thức.',
  },
];

/** Nhãn tiếng Việt cho từng loại chặn. */
export function blockKindLabel(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Chưa kết nối được — kiểm tra mã truy cập dịch vụ.';
    case 'BLOCKED-NO-API':
      return 'Chưa có đường API — chờ thêm API hoặc giữ ở hệ thống gốc';
    case 'HARD-BAN':
      return 'Không hỗ trợ trong phiên bản này';
  }
}

/** Câu giải thích ngắn cho một loại chặn (dùng ở trang shell). */
export function blockKindExplainer(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Dữ liệu này cần mã truy cập dịch vụ. Mã truy cập dịch vụ đã nối; nếu vẫn lỗi, kiểm tra hệ thống xác thực — trang hiển thị trạng thái chặn thật thay vì số liệu giả.';
    case 'BLOCKED-NO-API':
      return 'Dữ liệu nằm trong cơ sở dữ liệu qua kho dữ liệu/dịch vụ nghiệp vụ của hệ thống Base HOSP gốc, chưa có API nào cho cổng mới gọi. Cổng mới không ghi/đọc trực tiếp cơ sở dữ liệu, nên trang hiển thị trạng thái chặn thật thay vì số liệu giả.';
    case 'HARD-BAN':
      return 'Chức năng này hệ thống gốc cũng không làm được (mã xác thực đang tắt API ghi cơ sở dữ liệu hoặc gọi BHYT ngoài bị cấm gọi như kiểm tra). Không giả vờ chạy được.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}
