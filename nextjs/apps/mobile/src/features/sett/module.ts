/**
 * Shell module Sett — Kế toán viện phí (portal .NET 5221, Sett.API 7002).
 * Trạng thái: SHELL — chỉ có mô tả + lý do chặn, chưa có dữ liệu nghiệp vụ thật.
 * Sett là portal lớn nhất (127 controllers / 473 views), làm cuối cùng theo plan §4
 * vì rủi ro tiền tệ/số thập phân vi-VN (37.5 → 375 nếu sai culture).
 * Dữ liệu viện phí cần JWT + Sett.API. Không mock hóa đơn, không mock số tiền.
 */
import type { FeatureModule } from '../../lib/modules';

export const settModule: FeatureModule = {
  id: 'sett',
  name: 'Kế toán viện phí (Sett)',
  shortName: 'Sett',
  dotNetPort: 5221,
  apiPort: 7002,
  status: 'SHELL',
  blockedKind: 'BLOCKED-MOBILE-TOKEN',
  summary:
    'Thu viện phí, quyết toán BHYT, tra cứu hóa đơn — làm cuối cùng theo kế hoạch §4 (rủi ro tiền tệ vi-VN cao nhất, phải kiểm tra kỹ số/tiền/ngày). Đã mở trên di động cho nhân viên: tra cứu bệnh nhân + hàng đợi (mục Bệnh nhân / Hàng đợi, dữ liệu thật từ hệ thống bệnh viện, không cần mã truy cập); phần còn lại của mô-đun vẫn chặn.',
  unlock:
    'Tra cứu bệnh nhân + hàng đợi đã dùng được (không cần mã truy cập). Phần còn lại cần mã truy cập di động (quyết F-API-01; mã truy cập web chỉ cấp qua máy chủ) và kết nối hệ thống viện phí; kiểm tra tiền tệ/số thập phân vi-VN là mục bắt buộc trước khi mở.',
  actions: [
    'Tra cứu hóa đơn viện phí',
    'Thu viện phí',
    'Quyết toán BHYT',
    'Xem bảng giá',
  ],
};
