/**
 * Shell module PDS — Dược (portal .NET 5237, PDS.API 5337).
 * Trạng thái: SHELL — chỉ có mô tả + lý do chặn, chưa có dữ liệu nghiệp vụ thật.
 * PDS.API 5337 đã có endpoint parity (dot-150/151) nhưng cần token; app mobile
 * chưa có token riêng (F-API-01).
 * Tra cứu cách dùng thuốc / dạng bào chế (AllowAnonymous) nằm ở tab "Tra cứu thuốc",
 * không phải module này. Không mock thuốc, không mock tồn kho.
 */
import type { FeatureModule } from '../../lib/modules';

export const pdsModule: FeatureModule = {
  id: 'pds',
  name: 'Dược (PDS)',
  shortName: 'PDS',
  dotNetPort: 5237,
  apiPort: 5337,
  status: 'SHELL',
  blockedKind: 'BLOCKED-MOBILE-TOKEN',
  summary:
    'Nhập/xuất/tồn thuốc, phát thuốc cho bệnh nhân, kiểm kê — theo luồng dược chuẩn (nhập kho → cấp phát → tồn → kiểm kê).',
  unlock:
    'Hệ thống gốc đã có kết nối tương đương; ứng dụng di động cần mã truy cập riêng (quyết F-API-01) mới gọi được dữ liệu nghiệp vụ.',
  actions: [
    'Tra cứu tồn kho thuốc',
    'Nhập kho',
    'Xuất kho / phát thuốc',
    'Kiểm kê',
    'Quét mã thuốc bằng máy ảnh',
  ],
};
