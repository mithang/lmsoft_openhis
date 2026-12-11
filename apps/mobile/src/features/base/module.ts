/**
 * Shell module Base — Quản trị nền tảng (Base HOSP 5233 + Base Web 5238).
 * Trạng thái: SHELL — chỉ có mô tả + lý do chặn, chưa có dữ liệu nghiệp vụ thật.
 * Dữ liệu quản trị (tổ chức, khoa/phòng, người dùng, menu theo vai trò) đều cần
 * JWT BaseAPI (OrgList, GetsysDepartList, GetSysUserPage, GetMenuList → 401
 * khi không có Bearer, đã verify ở Phase 0). Không mock tổ chức/người dùng.
 */
import type { FeatureModule } from '../../lib/modules.js';

export const baseModule: FeatureModule = {
  id: 'base',
  name: 'Quản trị nền tảng (Base)',
  shortName: 'Base',
  dotNetPort: 5233,
  apiPort: 5333,
  status: 'SHELL',
  blockedKind: 'BLOCKED-JWT',
  summary:
    'Quản trị tổ chức, khoa/phòng, người dùng, vai trò, danh mục dùng chung — menu tĩnh 3 nhóm của Base Web (Quản trị hệ thống / Tổ chức / Dữ liệu cơ bản).',
  unlock:
    'Cần JWT BaseAPI: user quyết credential app nội bộ + chạy lại AuthCenter (8015/8016); riêng GetMenuList còn cần BuildLoginStatusOpr để có vai trò.',
  actions: [
    'Xem tổ chức',
    'Xem khoa / phòng',
    'Xem người dùng',
    'Xem menu theo vai trò',
  ],
};
