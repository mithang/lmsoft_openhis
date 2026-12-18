/**
 * Shell module CIS — Lâm sàng ngoại trú (portal .NET 5234, CIS.API 5334).
 * Trạng thái: SHELL — chỉ có mô tả + lý do chặn, chưa có dữ liệu nghiệp vụ thật.
 * Dữ liệu khám ngoại trú cần JWT BaseAPI (GetMenuList, GetUserInfo...) hoặc
 * endpoint CIS.API — cả hai đều chưa mở (xem docs/limitations.md).
 * Không mock bệnh nhân, không mock đơn thuốc.
 */
import type { FeatureModule } from '../../lib/modules';

export const cisModule: FeatureModule = {
  id: 'cis',
  name: 'Khám ngoại trú (CIS)',
  shortName: 'CIS',
  dotNetPort: 5234,
  apiPort: 5334,
  status: 'SHELL',
  blockedKind: 'BLOCKED-MOBILE-TOKEN',
  summary:
    'Đăng ký khám, khám bệnh, chỉ định, kê đơn, xem hồ sơ ngoại trú — theo luồng khám chuẩn (đăng ký → khám → chỉ định → thuốc → viện phí).',
  unlock:
    'Mã truy cập web đã mở qua máy chủ; ứng dụng di động cần mã truy cập riêng (quyết F-API-01) và/hoặc kết nối hệ thống gốc cho dữ liệu khám.',
  actions: [
    'Tra cứu bệnh nhân ngoại trú',
    'Đăng ký khám',
    'Kê đơn thuốc',
    'Chỉ định cận lâm sàng',
    'Xem hồ sơ khám',
  ],
};
