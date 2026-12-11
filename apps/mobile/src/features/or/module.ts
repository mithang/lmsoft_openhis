/**
 * Shell module OR — Phòng mổ (portal .NET 5231, OR.API 5331).
 * Trạng thái: SHELL — chỉ có mô tả + lý do chặn, chưa có dữ liệu nghiệp vụ thật.
 * Dữ liệu mổ đọc thẳng DB Newtouch_OR qua domain service, không gọi BaseAPI/OR.API
 * (xem ROUTE-INVENTORY.md web-or) — kể cả có JWT vẫn chưa có đường lấy lịch mổ.
 * OR.API GetToken là stub GETTOKEN_DISABLED có chủ đích (HARD-BAN, không tự mở).
 * Không mock ca mổ.
 */
import type { FeatureModule } from '../../lib/modules.js';

export const orModule: FeatureModule = {
  id: 'or',
  name: 'Phòng mổ (OR)',
  shortName: 'OR',
  dotNetPort: 5231,
  apiPort: 5331,
  status: 'SHELL',
  blockedKind: 'BLOCKED-NO-API',
  summary:
    'Lịch mổ, đăng ký mổ, theo dõi ca mổ (Chờ → Đang mổ → Xong) — theo luồng mổ chuẩn kiểu Epic OpTime / Cerner SurgiNet.',
  unlock:
    'Cần chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint mổ vào OR.API 5331; cấp token OR.API cần quyết bảo mật riêng (GetToken đang khóa có chủ đích).',
  actions: [
    'Xem lịch mổ hôm nay',
    'Đăng ký mổ',
    'Theo dõi trạng thái ca mổ',
    'Ghi nhận gây mê / phẫu thuật viên',
  ],
};
