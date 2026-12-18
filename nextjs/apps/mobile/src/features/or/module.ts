/**
 * Shell module OR — Phòng mổ (portal .NET 5231, OR.API 5331).
 * Trạng thái: SHELL — chỉ có mô tả + lý do chặn, chưa có dữ liệu nghiệp vụ thật.
 * OR.API 5331 đã có endpoint parity (dot-152) nhưng cần token; app mobile
 * chưa có token riêng (F-API-01).
 * Không mock ca mổ.
 */
import type { FeatureModule } from '../../lib/modules';

export const orModule: FeatureModule = {
  id: 'or',
  name: 'Phòng mổ (OR)',
  shortName: 'OR',
  dotNetPort: 5231,
  apiPort: 5331,
  status: 'SHELL',
  blockedKind: 'BLOCKED-MOBILE-TOKEN',
  summary:
    'Lịch mổ, đăng ký mổ, theo dõi ca mổ (Chờ → Đang mổ → Xong) — theo luồng mổ chuẩn kiểu Epic OpTime / Cerner SurgiNet.',
  unlock:
    'Hệ thống gốc đã có kết nối tương đương; ứng dụng di động cần mã truy cập riêng (quyết F-API-01) mới gọi được dữ liệu nghiệp vụ.',
  actions: [
    'Xem lịch mổ hôm nay',
    'Đăng ký mổ',
    'Theo dõi trạng thái ca mổ',
    'Ghi nhận gây mê / phẫu thuật viên',
  ],
};
