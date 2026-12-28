/**
 * Shell module Base — Quản trị nền tảng (Base HOSP Next.js web-base-hosp
 * 3533 + Base Web 5238). X-34 dot-3018: không còn dotNetPort của Web MVC
 * cũ — repoint atomic cùng SSO SiteBaseHospWebHost + nginx comment.
 * Trạng thái: SHELL — chỉ có mô tả + lý do chặn, chưa có dữ liệu nghiệp vụ thật.
 * Dữ liệu quản trị (tổ chức, khoa/phòng, người dùng, menu theo vai trò) đều cần
 * JWT BaseAPI (OrgList, GetsysDepartList, GetSysUserPage, GetMenuList → 401
 * khi không có Bearer, đã verify ở Phase 0). Không mock tổ chức/người dùng.
 */
import type { FeatureModule } from '../../lib/modules';

export const baseModule: FeatureModule = {
  id: 'base',
  name: 'Quản trị nền tảng (Base)',
  shortName: 'Base',
  apiPort: 5333,
  status: 'SHELL',
  blockedKind: 'BLOCKED-MOBILE-TOKEN',
  summary:
    'Quản trị tổ chức, khoa/phòng, người dùng, vai trò, danh mục dùng chung — danh mục chức năng cố định 3 nhóm của cổng quản trị nền tảng (Quản trị hệ thống / Tổ chức / Dữ liệu cơ bản).',
  unlock:
    'Mã truy cập web đã mở qua máy chủ; ứng dụng di động cần mã truy cập riêng để có vai trò.',
  actions: [
    'Xem tổ chức',
    'Xem khoa / phòng',
    'Xem người dùng',
    'Xem danh mục chức năng theo vai trò',
  ],
};
