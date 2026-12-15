/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: ROUTE-INVENTORY.md. UI dùng các hàm thuần này để hiển thị lý do chặn
 * nhất quán; trạng thái LIVE (401 thật hay chưa) do BFF /api/connection-status
 * probe trực tiếp khi tải trang.
 *
 * Điểm khác SSO (P2): Base Web KHÔNG có action GetModuleDataJson — menu của nó
 * là STATIC hardcode trong Views/Home/Index.cshtml (data-loadnavtree='false'),
 * nên không có integration "menu động" nào từ Web; menu theo vai trò chỉ còn là
 * probe BaseAPI GetMenuList. Toàn bộ dữ liệu danh mục (17 controller) đọc
 * repository/domain service TRỰC TIẾP trong Base Web .NET 5238 — không có
 * endpoint BaseAPI tương đương cho BFF gọi (BLOCKED-NO-API).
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
  'Dữ liệu nằm trong DB qua repository/domain service của Base Web .NET 5238, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc API riêng) hoặc giữ trang này ở bản .NET.';

export const BLOCKED_INTEGRATIONS: BlockedIntegration[] = [
  {
    id: 'menu',
    name: 'Menu theo vai trò',
    endpoint: 'POST api/system/GetMenuList',
    kind: 'BLOCKED-JWT',
    unlock: `Đã nối JWT dịch vụ His.NextJS qua AuthCenter (dot-160); nếu vẫn lỗi, kiểm tra AuthCenter/BaseAPI và env SVC_NEXTJS_*. Lưu ý: menu hiển thị của Base Web là menu TĨNH hardcode (không lọc theo vai trò) nên kể cả khi mở khóa, sidebar vẫn giữ 3 nhóm tĩnh như bản .NET.`,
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
      'Base Web CÓ action UALogin (đọc token SSO trực tiếp từ Redis + AddCurrent). Portal Next.js không đọc được Redis SSO và cần JWT BaseAPI để xác thực token (GetUserInfo) + credential app nội bộ. Không tự mint phiên từ token chưa kiểm chứng.',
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
    name: 'Dữ liệu dùng chung client (từ điển + tổ chức cấp cao nhất)',
    endpoint: 'ClientsData/GetClientsDataJson (Base Web 5238)',
    kind: 'BLOCKED-NO-API',
    unlock: NO_API_UNLOCK,
  },
  {
    id: 'master-data',
    name: 'Dữ liệu danh mục quản trị (17 controller: từ điển, cơ sở, ứng dụng, cấu hình, thuốc, phục hồi, chẩn đoán...)',
    endpoint: '*/GetGridJson + GetFormJson + SubmitForm + DeleteForm → repository/domain service Base Web 5238',
    kind: 'BLOCKED-NO-API',
    unlock: NO_API_UNLOCK,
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
      'Không mở được: captcha đang TẮT (Is_CheckChkCode=false) ở appsettings Base Web và bản .NET trả 404 khi tắt; không bật lại captcha trong portal mới.',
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
      return 'Dữ liệu nằm trong DB qua repository/domain service của Base Web .NET 5238, không có endpoint API nào cho BFF gọi. BFF không ghi/đọc trực tiếp DB, nên trang hiển thị trạng thái chặn thật thay vì số liệu giả.';
    case 'HARD-BAN':
      return 'Chức năng này bản .NET gốc cũng không làm được (captcha đang tắt / endpoint ghi DB bị cấm gọi như probe). Không giả vờ chạy được.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}
