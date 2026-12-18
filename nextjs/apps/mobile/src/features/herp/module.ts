/**
 * Shell module Herp — Vật tư / Kho (portal .NET 5236, Herp.API 5336).
 * Trạng thái: SHELL — chỉ có mô tả + lý do chặn, chưa có dữ liệu nghiệp vụ thật.
 * Herp.API 5336 đã có endpoint parity (dot-146) nhưng cần token; app mobile
 * chưa có token riêng (F-API-01). Không mock vật tư, không mock tồn kho.
 */
import type { FeatureModule } from '../../lib/modules';

export const herpModule: FeatureModule = {
  id: 'herp',
  name: 'Vật tư / Kho (Herp)',
  shortName: 'Herp',
  dotNetPort: 5236,
  apiPort: 5336,
  status: 'SHELL',
  blockedKind: 'BLOCKED-MOBILE-TOKEN',
  summary:
    'Quản lý vật tư tiêu hao, nhập/xuất kho vật tư, kiểm kê kho — theo luồng kho chuẩn (nhập → xuất → tồn → kiểm kê).',
  unlock:
    'Hệ thống gốc đã có kết nối tương đương; ứng dụng di động cần mã truy cập riêng (quyết F-API-01) mới gọi được dữ liệu nghiệp vụ.',
  actions: [
    'Tra cứu tồn kho vật tư',
    'Nhập kho vật tư',
    'Xuất kho vật tư',
    'Kiểm kê kho',
    'Quét mã vật tư bằng máy ảnh',
  ],
};
