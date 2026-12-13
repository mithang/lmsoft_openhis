/** Dictionary tiếng Việt dùng chung (vi-VN). Chuỗi chưa dịch: ghi rõ, không tự dịch bừa. */
export const vi = {
  common: {
    appName: 'Viet HIS',
    search: 'Tìm kiếm',
    filter: 'Lọc',
    save: 'Lưu',
    cancel: 'Hủy',
    close: 'Đóng',
    back: 'Quay lại',
    confirm: 'Xác nhận',
    loading: 'Đang tải...',
    noData: 'Chưa có dữ liệu',
    error: 'Đã xảy ra lỗi',
    retry: 'Thử lại',
    total: 'Tổng cộng',
    page: 'Trang',
    of: 'trên',
    rowsPerPage: 'Số dòng mỗi trang',
    login: 'Đăng nhập',
    logout: 'Đăng xuất',
    username: 'Tên đăng nhập',
    password: 'Mật khẩu',
    required: 'Bắt buộc nhập',
  },
  auth: {
    loginTitle: 'Đăng nhập hệ thống',
    loginSubtitle: 'Dùng tài khoản SSO của bệnh viện',
    loginViaSso: 'Đăng nhập qua SSO .NET',
    loginFailed: 'Tên đăng nhập hoặc mật khẩu không đúng',
    sessionExpired: 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại',
    welcome: 'Xin chào',
  },
  nav: {
    dashboard: 'Tổng quan',
    organizations: 'Tổ chức',
    departments: 'Khoa / Phòng',
    users: 'Người dùng',
    menu: 'Chức năng',
  },
  dashboard: {
    title: 'Tổng quan hệ thống',
    subtitle: 'Dữ liệu thật từ BaseAPI .NET qua BFF',
    orgCount: 'Tổ chức',
    deptCount: 'Khoa / Phòng',
    userCount: 'Người dùng',
    sampleNote: 'Trang mẫu Phase 0 — dữ liệu thật, không mock.',
  },
  errors: {
    network: 'Không kết nối được máy chủ, vui lòng kiểm tra mạng và thử lại',
    server: 'Máy chủ gặp lỗi, vui lòng thử lại sau',
    unauthorized: 'Phiên đăng nhập không hợp lệ, vui lòng đăng nhập lại',
    notFound: 'Không tìm thấy dữ liệu',
  },
  /** Chuỗi CHƯA DỊCH — giữ nguyên, không tự dịch bừa (ghi rõ nguồn khi bổ sung). */
  untranslated: [] as string[],
} as const;

export type ViDict = typeof vi;
