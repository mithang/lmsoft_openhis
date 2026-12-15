/**
 * Trạng thái chặn tích hợp — dữ liệu tĩnh mô tả (không phải dữ liệu production).
 * Nguồn: ROUTE-INVENTORY.md. UI dùng các hàm thuần này để hiển thị lý do chặn
 * nhất quán; trạng thái LIVE (401 thật hay chưa) do BFF /api/connection-status
 * probe trực tiếp khi tải trang.
 *
 * Phân loại theo nơi đọc dữ liệu thật trong code Herp Web .NET:
 * - BLOCKED-JWT: dữ liệu qua BaseAPI 7001, cần JWT (menu/tổ chức/khoa/người
 *   dùng/thông tin người dùng; UALogin nhận phiên SSO).
 * - BLOCKED-NO-API: dữ liệu qua domain service/repo của Herp Web 5236 đọc thẳng
 *   DB NewtouchHIS_herp (HerpDb) + NewtouchHIS_Base (BaseDb) — không có endpoint
 *   API nào cho BFF gọi; Herp.API 5336 chỉ có Auth GetToken/GetTokenbyProxy
 *   (cần credential thật qua CheckPwd, đang SHED) + Default scaffold.
 * - HARD-BAN: báo cáo SSRS (.rdl, không có bản .NET Core) + trang Test stub.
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
    unlock: 'Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016).',
  },
  {
    id: 'herp-stock',
    name: 'Tồn kho vật tư',
    endpoint: 'StorageController.WarehouseStorageQuery / GetWarehouseStorage (HerpDb kf_kcxx)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tồn kho vào Herp.API 5336.',
  },
  {
    id: 'herp-purchase',
    name: 'Mua hàng vật tư',
    endpoint: 'PurchaseController.GetPurchaseGridJson / PurchaseDmnService (HerpDb cg_*)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint mua hàng vào Herp.API 5336.',
  },
  {
    id: 'herp-storage',
    name: 'Nhập / xuất kho',
    endpoint: 'StorageController.SaveInStorageInfo / SaveOutStorageInfo (HerpDb kf_crkmx)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint nhập/xuất kho vào Herp.API 5336.',
  },
  {
    id: 'herp-token',
    name: 'Token Herp.API',
    endpoint: 'POST api/Auth/GetToken (Herp.API 5336 — kiểm tra credential thật qua CheckPwd)',
    kind: 'BLOCKED-NO-API',
    unlock: 'Chạy lại Herp.API 5336; token chỉ cấp khi CheckPwd xác nhận credential thật, không cấp thử.',
  },
  {
    id: 'herp-report',
    name: 'Báo cáo SSRS',
    endpoint: 'ReportController.Index / PrintReport — 13 báo cáo .rdl gốc, không có bản .NET Core',
    kind: 'HARD-BAN',
    unlock: 'Không mở: cần làm lại báo cáo bằng công cụ báo cáo mới (hạng mục riêng, không giả dữ liệu).',
  },
];

export function findBlocked(id: string): BlockedIntegration | undefined {
  return BLOCKED_INTEGRATIONS.find((b) => b.id === id);
}

export function blockKindLabel(kind: BlockKind): string {
  if (kind === 'BLOCKED-JWT') return 'Chưa kết nối được — chờ credential app nội bộ (BLOCKED-JWT).';
  if (kind === 'BLOCKED-NO-API') return 'Chưa có đường API — chờ chạy lại dịch vụ .NET hoặc thêm endpoint (BLOCKED-NO-API).';
  return 'Không làm được ở bản gốc — cấm làm lại (HARD-BAN).';
}

export function blockKindExplainer(kind: BlockKind): string {
  if (kind === 'BLOCKED-JWT')
    return 'BaseAPI yêu cầu JWT Bearer cho endpoint này. JWT do AuthCenter cấp (8015/8016, đang dừng) và cần app đã đăng ký + key — quyết định “internal-client credential source” đang chờ user từ 2026-10-27. BFF không tự tạo token, không đoán credential.';
  if (kind === 'BLOCKED-NO-API')
    return 'Dữ liệu nằm ở DB Herp nội bộ, chỉ Herp Web .NET 5236 (đang dừng) đọc được qua domain service/repo. Không có endpoint API nào cho BFF gọi nên trang chỉ hiển thị trạng thái chặn thật, không danh sách giả.';
  return 'Bản .NET gốc cũng không làm được chức năng này (trang stub / báo cáo SSRS không có bản .NET Core), nên portal mới không làm lại và không hiển thị dữ liệu giả.';
}
