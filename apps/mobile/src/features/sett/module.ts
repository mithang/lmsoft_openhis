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
  blockedKind: 'BLOCKED-JWT',
  summary:
    'Thu viện phí, quyết toán BHYT, tra cứu hóa đơn — làm cuối cùng theo plan §4 (rủi ro tiền tệ vi-VN cao nhất, phải test kỹ số/tiền/ngày). Đã mở trên mobile cho nhân viên: tra cứu bệnh nhân + hàng đợi (tab Bệnh nhân / Hàng đợi, dữ liệu thật qua Sett.API tokenless, không cần JWT); phần còn lại của mô-đun vẫn chặn.',
  unlock:
    'Tra cứu bệnh nhân + hàng đợi đã dùng được (không cần JWT). Phần còn lại cần JWT BaseAPI (user quyết credential app nội bộ + chạy lại AuthCenter 8015/8016) và Sett.API 7002; test tiền tệ/số thập phân vi-VN là mục bắt buộc trước khi mở.',
  actions: [
    'Tra cứu hóa đơn viện phí',
    'Thu viện phí',
    'Quyết toán BHYT',
    'Xem bảng giá',
  ],
};
