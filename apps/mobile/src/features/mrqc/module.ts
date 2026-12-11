/**
 * Shell module MRQC — Kiểm soát chất lượng hồ sơ (portal .NET 5220, MRQC.API 5320).
 * Trạng thái: SHELL — chỉ có mô tả + lý do chặn, chưa có dữ liệu nghiệp vụ thật.
 * Dữ liệu QC (danh sách hồ sơ chờ QC, chấm điểm, tin nhắn) cần token AuthCenter
 * (central API) hoặc DB MRQC nội bộ (MRQC Web 5220 đang shed).
 * Riêng "Tra cứu thuốc" (cách dùng thuốc / dạng bào chế, AllowAnonymous) đã làm
 * được thật ở tab Tra cứu thuốc — không phải dữ liệu QC (xem web-mrqc README).
 * Không mock hồ sơ, không mock điểm QC.
 */
import type { FeatureModule } from '../../lib/modules.js';

export const mrqcModule: FeatureModule = {
  id: 'mrqc',
  name: 'Kiểm soát chất lượng HS (MRQC)',
  shortName: 'MRQC',
  dotNetPort: 5220,
  apiPort: 5320,
  status: 'SHELL',
  blockedKind: 'BLOCKED-JWT',
  summary:
    'Danh sách hồ sơ chờ QC → xem hồ sơ → chấm điểm theo hạng mục → ghi thiếu sót → gửi phản hồi — theo luồng chart-review Epic/Cerner.',
  unlock:
    'Cần JWT BaseAPI / token AuthCenter (user quyết credential + chạy lại AuthCenter 8015/8016) và chạy lại MRQC Web 5220 / MRQC.API 5320 cho dữ liệu chấm điểm.',
  actions: [
    'Danh sách hồ sơ chờ QC',
    'Xem trước hồ sơ',
    'Chấm điểm QC',
    'Tin nhắn QC',
    'Đơn xin bệnh án',
  ],
};
