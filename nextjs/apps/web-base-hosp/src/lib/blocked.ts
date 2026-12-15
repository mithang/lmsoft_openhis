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
  'Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016).';
const NO_API_UNLOCK =
  'Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET.';

export const BLOCKED_INTEGRATIONS: BlockedIntegration[] = [
  {
    id: 'menu',
    name: 'Menu theo vai trò (động, theo TopOrg)',
    endpoint: 'ClientsData/GetClientsDataJson → GetMenuListByTopOrg + POST api/system/GetMenuList',
    kind: 'BLOCKED-JWT',
    unlock: `Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*. Lưu ý: menu HOSP là menu ĐỘNG theo vai trò (khác menu TĨNH của Base Web); kể cả khi mở khóa, BFF vẫn cần BuildLoginStatusOpr để có OrganizeId + RoleIdList (menu query chạy trên Base DB, RoleIdList session xây từ UnionDb có thể không khớp — code gốc đã có fallback re-resolve, xem ClientsDataController.cs:134-143).`,
  },
  {
    id: 'reg-apps',
    name: 'Ứng dụng đã đăng ký',
    endpoint: 'POST api/system/GetRegAppList',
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
    unlock: JWT_UNLOCK,
  },
  {
    id: 'sso-adopt',
    name: 'Nhận phiên SSO .NET về portal Next.js (UALogin)',
    endpoint: 'Login/UALogin?access_token=<redacted>',
    kind: 'BLOCKED-JWT',
    unlock:
      'Base HOSP CÓ action UALogin (mint trực tiếp từ Redis như MRMS — đọc token SSO trong Redis Db 0 + AddCurrent, không gọi API ngoài). Portal Next.js không đọc được Redis SSO và cần JWT BaseAPI để xác thực token (GetUserInfo) + credential app nội bộ. Không tự mint phiên từ token chưa kiểm chứng.',
  },
  {
    id: 'hosp-api-notice',
    name: 'Thông báo qua HOSP.API (Notice)',
    endpoint: 'HOSP.API 5333 Notice/Get + SendNoticeToUser [DefaultAuthorize]',
    kind: 'BLOCKED-JWT',
    unlock:
      'Cần token HOSP.API qua Auth/GetToken bằng tài khoản dịch vụ svc-nextjs (đường này đã verify sống ở dot-77 cho MedicineSupplier/Query: GetToken kiểm tra credential thật qua BaseAPI CheckPwd, KHÔNG qua Authorized()/xt_accessregistor — chỉ GetTokenbyProxy mới dùng Authorized()).',
  },
  {
    id: 'visit-num',
    name: 'Số lượng người khám 12 tháng (biểu đồ trang chủ)',
    endpoint: 'Home/GetVisitNum → ICommonDmnService.GetVisitNum',
    kind: 'BLOCKED-NO-API',
    unlock: NO_API_UNLOCK,
  },
  {
    id: 'clients-data',
    name: 'Dữ liệu dùng chung client (từ điển + menu theo vai trò)',
    endpoint: 'ClientsData/GetClientsDataJson (Base HOSP 5233)',
    kind: 'BLOCKED-NO-API',
    unlock: NO_API_UNLOCK,
  },
  {
    id: 'master-data',
    name: 'Dữ liệu danh mục quản trị (60 class controller: tổ chức, khoa/phòng, nhân viên, vai trò/quyền, thuốc, thanh toán, phục hồi, sản phẩm...)',
    endpoint: '*/GetGridJson + GetFormJson + SubmitForm + DeleteForm → repository/domain service Base HOSP 5233',
    kind: 'BLOCKED-NO-API',
    unlock: `${NO_API_UNLOCK} Ngoại lệ đã mở ở dot-81: phần ĐỌC danh mục thuốc / nhóm thu phí / hạng mục thu phí / vật tư qua WebAPI.Manage 8016 BaseData (app-token PDS → API.Manage); phần GHI của các danh mục này vẫn chặn, chờ quyết #1.`,
  },
  {
    id: 'unique-value',
    name: 'Sinh giá trị duy nhất cho trường nghiệp vụ',
    endpoint: 'Home/GetNewFieldUniqueValue → EFDBBaseFuncHelper (GHI vào DB Sett)',
    kind: 'HARD-BAN',
    unlock:
      'Không mở được: action này GHI vào DB Sett live (sinh số chứng từ) nên KHÔNG BAO GIỜ được gọi như probe đọc. Chỉ dùng trong luồng ghi thật khi đã có endpoint ghi chính thức.',
  },
  {
    id: 'authcode',
    name: 'Mã xác minh (captcha) đăng nhập',
    endpoint: 'Login/GetAuthCode',
    kind: 'HARD-BAN',
    unlock:
      'Không mở được: captcha đang TẮT (Is_CheckChkCode=false) ở appsettings Base HOSP và bản .NET trả 404 khi tắt; không bật lại captcha trong portal mới.',
  },
  {
    id: 'ward-bed-write',
    name: 'Ghi giường bệnh (chuyển / đặt / khóa giường)',
    endpoint: 'HOSP.API 5333 Ward/UpdateBedOccupy + SysWardBed/SubmitForm + DeleteForm',
    kind: 'BLOCKED-NO-API',
    unlock:
      'Phần ĐỌC của sơ đồ giường đã mở ở dot-78 (khu bệnh + quan hệ khoa–khu qua BaseAPI app-token, BN nội trú qua Sett.API InHosPatientQuery). Phần GHI vẫn chặn: chuyển/đặt/khóa giường là ghi, cần quyết mở khóa ghi riêng (#1); endpoint ghi HOSP.API Ward/UpdateBedOccupy chưa được gọi. KHÔNG có endpoint đọc trạng thái giường / tổng số giường (bảng xt_cw) nên UI không hiện tổng số.',
  },
  {
    id: 'yibao-upload',
    name: 'Tải dữ liệu lên BHYT (YibaoUploadApi)',
    endpoint: 'SysChargeItem/YibaoUploadApi + SysMedicine/YibaoUploadApi → API BHYT ngoài',
    kind: 'HARD-BAN',
    unlock:
      'Không mở được: action này GỌI API BHYT bên ngoài (ghi dữ liệu bảo hiểm thật) nên KHÔNG BAO GIỜ được gọi như probe đọc. Chỉ dùng trong luồng tải BHYT thật khi đã có endpoint chính thức.',
  },
];

/** Nhãn tiếng Việt cho từng loại chặn. */
export function blockKindLabel(kind: BlockKind): string {
  switch (kind) {
    case 'BLOCKED-JWT':
      return 'Chưa kết nối được — chờ credential app nội bộ (BLOCKED-JWT)';
    case 'BLOCKED-NO-API':
      return 'Chưa có đường API — chờ thêm endpoint hoặc giữ ở bản .NET (BLOCKED-NO-API)';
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
      return 'Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API nào cho BFF gọi. BFF không ghi/đọc trực tiếp DB, nên trang hiển thị trạng thái chặn thật thay vì số liệu giả.';
    case 'HARD-BAN':
      return 'Chức năng này bản .NET gốc cũng không làm được (captcha đang tắt / endpoint ghi DB hoặc gọi BHYT ngoài bị cấm gọi như probe). Không giả vờ chạy được.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}
