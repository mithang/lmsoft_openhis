/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: ROUTE-INVENTORY.md. UI dùng các hàm thuần này để hiển thị lý do chặn
 * nhất quán; trạng thái LIVE (401 thật hay chưa) do BFF /api/connection-status
 * probe trực tiếp khi tải trang.
 *
 * Phân loại theo nơi đọc dữ liệu thật trong code PDS Web .NET:
 * - BLOCKED-JWT: dữ liệu qua BaseAPI 7001, cần JWT (menu/tổ chức/khoa/người
 *   dùng/thông tin người dùng; UALogin nhận phiên SSO). Riêng phát thuốc ngoại
 *   trú: dữ liệu qua Sett.API 7002, cần token Sett.API do SiteSettAPIHelper
 *   cấp qua GetTokenFromApi (F-API-01 localhost-trust — chờ user quyết).
 * - BLOCKED-NO-API: dữ liệu qua domain service/repo của PDS Web 5237 đọc thẳng
 *   DB NewtouchHIS_PDS / NewtouchHIS_Base (PDS hardcode [NewtouchHIS_Base] nên
 *   trên STG nó đọc demo DB — BFF KHÔNG bao giờ ghi/đọc trực tiếp DB).
 *   PDS.API 5337 có endpoint dược thật (Stock/Outpatient/Hospitalization...) nhưng
 *   tất cả đều [DefaultAuthorize] — cần token Redis do PDS.API GetToken cấp
 *   (cần app đăng ký + Authorized() qua AccessIdentity — cùng quyết credential
 *   app nội bộ đang chờ).
 * - HARD-BAN: testPrint (trang in thử, không phải nghiệp vụ); Home/Default KHÔNG
 *   hard-ban ở PDS (dashboard thật, số liệu từ HomePageStatisticsApp — chỉ SHELL).
 * Deferred (không tự quyết): xt_sfdl options A–F / G40 (chờ user quyết);
 * PDS-07 menu cleanup script (ghi demo DB — cần phê duyệt riêng, không chạy);
 * K26-D1 PriceAdjustmentApproval header clip + K37-D1 detail grid mobile squeeze
 * (deferred, xem ROUTE-INVENTORY.md §6).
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

const JWT_UNLOCK = 'Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016).';
const NOAPI_UNLOCK = 'Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337.';

export const BLOCKED_INTEGRATIONS: BlockedIntegration[] = [
  { id: 'menu', name: 'Menu theo vai trò', endpoint: 'POST api/system/GetMenuList', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'orgs', name: 'Tổ chức', endpoint: 'POST api/organize/OrgList', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'departments', name: 'Khoa / Phòng', endpoint: 'POST api/organize/GetsysDepartList', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'users', name: 'Người dùng', endpoint: 'POST api/sysuser/GetSysUserPage', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'user-info', name: 'Thông tin người dùng (vai trò/khoa)', endpoint: 'POST api/login/GetUserInfo + BuildLoginStatusOpr', kind: 'BLOCKED-JWT', unlock: JWT_UNLOCK },
  { id: 'pds-purchase', name: 'Mua thuốc / đặt hàng', endpoint: 'DB PDS nội bộ — PurchaseRepo / PurchaseBillRepo (chỉ PDS Web 5237 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'pds-instorage', name: 'Nhập kho thuốc', endpoint: 'DB PDS nội bộ — DrugStorageApp / DrugStorageDmnService (chỉ PDS Web 5237 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'pds-delivery', name: 'Xuất kho / cấp phát cho khoa / chuyển kho / trả hàng', endpoint: 'DB PDS nội bộ — DrugStorageDmnService (chỉ PDS Web 5237 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'pds-dispense-out', name: 'Phát thuốc ngoại trú', endpoint: 'Sett.API api/OutpatientPharmacy/WaitingDispenseMedicineQuery (qua SiteSettAPIHelper — cần token Sett.API)', kind: 'BLOCKED-JWT', unlock: 'Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*.' },
  { id: 'pds-dispense-in', name: 'Phát thuốc nội trú', endpoint: 'DB PDS nội bộ — HospitalizationPharmacy (IDrugStorageApp, zy_ypyzxx) + PDS.API api/Hospitalization/ZYTYInterface', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK + ' PDS.API ZYTYInterface cần token Redis do PDS.API GetToken cấp (app đăng ký + Authorized()).' },
  { id: 'pds-stock', name: 'Tồn kho thuốc', endpoint: 'DB PDS nội bộ — DrugStorageApp.GetYpKcslAndYpdw / StockController.Query (PDS.API 5337, [DefaultAuthorize])', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK + ' PDS.API Stock.Query cần token Redis do PDS.API GetToken cấp.' },
  { id: 'pds-inventory', name: 'Kiểm kê kho', endpoint: 'DB PDS nội bộ — PharmacyDrugStorageDmnService.StockInventoryV3 (chỉ PDS Web 5237 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'pds-medicine', name: 'Danh mục thuốc', endpoint: 'DB PDS nội bộ — MedicineInfoParam / SysMedicine (chỉ PDS Web 5237 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'pds-price', name: 'Duyệt điều chỉnh giá', endpoint: 'DB PDS nội bộ — DrugStorageController.PriceAdjustmentApproval (chỉ PDS Web 5237 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK + ' Lưu ý LOOP-1000 K26-D1: header trang duyệt giá bị clip trên code user đã sửa — deferred, không tự sửa.' },
  { id: 'pds-expiry', name: 'Thuốc quá hạn / sắp hết hạn', endpoint: 'DB PDS nội bộ — GqYpcx / JsYpcx / MedicineController.GetExpiredDrugsGridJson (chỉ PDS Web 5237 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'pds-report', name: 'Báo cáo dược', endpoint: 'DB PDS nội bộ — ReportManage (YpckQuery/Ypfy/Zyfytj...) + ReportServer.HOST (chỉ PDS Web 5237 đọc được)', kind: 'BLOCKED-NO-API', unlock: 'Chạy lại PDS Web 5237 + Report Server, hoặc thêm endpoint báo cáo vào PDS.API 5337.' },
  { id: 'pds-dict', name: 'Từ điển / danh mục nền', endpoint: 'DB PDS nội bộ — DictionariesController / AntibioticType / PharmacyDepartment / PharmacyWindow (chỉ PDS Web 5237 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'pds-system', name: 'Quản trị hệ thống (module/vai trò)', endpoint: 'DB Base nội bộ — Module/Role/RoleAuthorize/Staff/Organize (chỉ PDS Web 5237 đọc được)', kind: 'BLOCKED-NO-API', unlock: NOAPI_UNLOCK },
  { id: 'pds-api', name: 'PDS.API — dữ liệu dược qua API', endpoint: 'POST api/Stock/Query, api/Outpatient/*, api/Hospitalization/ZYTYInterface (port 5337, [DefaultAuthorize])', kind: 'BLOCKED-NO-API', unlock: 'Chạy lại PDS.API 5337 (đang dừng theo lệnh RAM) + cấp token Redis qua PDS.API GetToken (cần app đăng ký + Authorized()).' },
  { id: 'pds-testprint', name: 'Trang in thử (testPrint)', endpoint: 'PDS Web Views/testPrint/Index.cshtml — trang in thử của vendor, không phải nghiệp vụ', kind: 'HARD-BAN', unlock: 'Không mở: trang thử nghiệm in ấn, không có luồng nghiệp vụ.' },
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
      return 'Dữ liệu này cần JWT của BaseAPI .NET hoặc token Sett.API. BFF không tự tạo token, không đoán credential — chờ user quyết nguồn credential app nội bộ và chạy lại AuthCenter (quyết F-API-01 cho token Sett.API).';
    case 'BLOCKED-NO-API':
      return 'Dữ liệu này nằm trong DB nội bộ mà chỉ PDS Web .NET đọc trực tiếp được; hiện chưa có endpoint API nào cho portal mới gọi. BFF không ghi/đọc trực tiếp DB — và PDS hardcode [NewtouchHIS_Base] nên trên STG nó đọc demo DB, tuyệt đối không làm write test trên demo DB.';
    case 'HARD-BAN':
      return 'Bản .NET gốc cũng không làm được mục này (trang thử nghiệm của vendor). Portal mới không giả vờ làm được.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}
