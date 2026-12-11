/**
 * Shell module CIS — Lâm sàng ngoại trú (portal .NET 5234, CIS.API 5334).
 * Trạng thái: SHELL — chỉ có mô tả + lý do chặn, chưa có dữ liệu nghiệp vụ thật.
 * Dữ liệu khám ngoại trú cần JWT BaseAPI (GetMenuList, GetUserInfo...) hoặc
 * endpoint CIS.API — cả hai đều chưa mở (xem docs/limitations.md).
 * Không mock bệnh nhân, không mock đơn thuốc.
 */
import type { FeatureModule } from '../../lib/modules.js';

export const cisModule: FeatureModule = {
  id: 'cis',
  name: 'Khám ngoại trú (CIS)',
  shortName: 'CIS',
  dotNetPort: 5234,
  apiPort: 5334,
  status: 'SHELL',
  blockedKind: 'BLOCKED-JWT',
  summary:
    'Đăng ký khám, khám bệnh, chỉ định, kê đơn, xem hồ sơ ngoại trú — theo luồng khám chuẩn (đăng ký → khám → chỉ định → thuốc → viện phí).',
  unlock:
    'Cần JWT BaseAPI (user quyết credential app nội bộ + chạy lại AuthCenter 8015/8016) và/hoặc endpoint CIS.API cho dữ liệu khám.',
  actions: [
    'Tra cứu bệnh nhân ngoại trú',
    'Đăng ký khám',
    'Kê đơn thuốc',
    'Chỉ định cận lâm sàng',
    'Xem hồ sơ khám',
  ],
};
