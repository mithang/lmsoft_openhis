/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: ROUTE-INVENTORY.md. UI dùng các hàm thuần này để hiển thị lý do chặn
 * nhất quán; trạng thái LIVE (401 thật hay chưa) do BFF /api/connection-status
 * probe trực tiếp khi tải trang.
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
    id: 'app-menu',
    name: 'Menu theo ứng dụng (cổng chọn app)',
    endpoint: 'POST api/system/GetAppMenuList + GetMenuListbyAppId',
    kind: 'BLOCKED-JWT',
    unlock: 'Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016).',
  },
  {
    id: 'reg-apps',
    name: 'Ứng dụng đã đăng ký (chọn ứng dụng để mở)',
    endpoint: 'POST api/system/GetRegAppList',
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
    id: 'sso-adopt',
    name: 'Nhận phiên SSO .NET về portal Next.js',
    endpoint: 'Login/UALogin?access_token= + POST api/login/GetUserInfo',
    kind: 'BLOCKED-JWT',
    unlock: 'Cần JWT BaseAPI để xác thực token SSO (GetUserInfo) + credential app nội bộ. Không có action UALogin trong code SSO — SSO chỉ cấp địa chỉ UALogin cho portal đích qua GetUALoginAddres.',
  },
  {
    id: 'shortcut-menu',
    name: 'Menu phím tắt / bàn làm việc',
    endpoint: 'Home/GetShortcutMenuList + SaveShortcutMenu (domain service SSO Web 5208)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Dữ liệu nằm trong DB qua domain service của SSO Web .NET 5208, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc API riêng) hoặc giữ trang này ở bản .NET.',
  },
  {
    id: 'duty-stats',
    name: 'Thống kê theo vai trò (thu ngân / bác sĩ / điều dưỡng)',
    endpoint: 'Home/GetUserDutyList + GetDutyTotalList (domain service SSO Web 5208)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Dữ liệu nằm trong DB qua domain service của SSO Web .NET 5208, không có endpoint API cho BFF.',
  },
  {
    id: 'roles',
    name: 'Vai trò hệ thống',
    endpoint: 'SysManage/SysRole/* (domain service ISysRoleDmnService, SSO Web 5208)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Dữ liệu nằm trong DB qua domain service của SSO Web .NET 5208, không có endpoint API cho BFF. Cần thêm endpoint hoặc giữ ở bản .NET.',
  },
  {
    id: 'sys-users',
    name: 'Người dùng quản trị (danh sách + vai trò)',
    endpoint: 'SysManage/User/GetPagintionGridJson + UpdateUserRole (domain service SSO Web 5208)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Dữ liệu nằm trong DB qua domain service của SSO Web .NET 5208, không có endpoint API cho BFF.',
  },
  {
    id: 'notices',
    name: 'Thông báo hệ thống',
    endpoint: 'SysManage/Notice/GetNoticeList + NoticeStuRead (MsgQueue domain service, SSO Web 5208)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Dữ liệu nằm trong DB qua domain service của SSO Web .NET 5208, không có endpoint API cho BFF.',
  },
  {
    id: 'clients-data',
    name: 'Dữ liệu dùng chung client (nhóm lớn, nhân sự theo nhiệm vụ, mã lỗi)',
    endpoint: 'ClientsData/GetClientsDataJson + GetAsyncClientsDataJson (domain service SSO Web 5208)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Dữ liệu nằm trong DB qua domain service của SSO Web .NET 5208; một phần có endpoint BaseAPI tương ứng nhưng đều cần JWT. Cần JWT + thêm endpoint.',
  },
  {
    id: 'sys-module',
    name: 'Quản trị menu hệ thống (cây menu, lưu/xóa, đồng bộ menu)',
    endpoint: 'SysManage/SysModule/* (domain service ISysModuleDmnService, SSO Web 5208)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Cần thêm endpoint cho menu, hoặc giữ ở bản .NET. BaseAPI có endpoint tương đương (GetMenuListbyAppId / AddMenu) nhưng SSO Web không gọi chúng — nối 2 đường này cần thêm JWT.',
  },
  {
    id: 'authcode',
    name: 'Mã xác minh (captcha) đăng nhập',
    endpoint: 'Login/GetAuthCode',
    kind: 'HARD-BAN',
    unlock: 'Không mở được: captcha đang TẮT (Is_CheckChkCode=false) ở appsettings SSO và bản .NET trả 404 khi tắt; không bật lại captcha trong portal mới.',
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
      return 'Dữ liệu nằm trong DB qua domain service của SSO Web .NET 5208, không có endpoint API nào cho BFF gọi. BFF không ghi/đọc trực tiếp DB, nên trang hiển thị trạng thái chặn thật thay vì số liệu giả.';
    case 'HARD-BAN':
      return 'Chức năng này bản .NET gốc cũng không làm được (captcha đang tắt / giới hạn nhà cung cấp). Không giả vờ chạy được.';
  }
}

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}
