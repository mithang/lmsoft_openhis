/**
 * Shell module Herp — Vật tư / Kho (portal .NET 5236, Herp.API 5336).
 * Trạng thái: SHELL — chỉ có mô tả + lý do chặn, chưa có dữ liệu nghiệp vụ thật.
 * Herp.API 5336 chỉ có Auth/GetToken (+ GetTokenbyProxy) — không endpoint nghiệp vụ
 * kho nào (xem ROUTE-INVENTORY.md web-herp). Không mock vật tư, không mock tồn kho.
 */
import type { FeatureModule } from '../../lib/modules.js';

export const herpModule: FeatureModule = {
  id: 'herp',
  name: 'Vật tư / Kho (Herp)',
  shortName: 'Herp',
  dotNetPort: 5236,
  apiPort: 5336,
  status: 'SHELL',
  blockedKind: 'BLOCKED-NO-API',
  summary:
    'Quản lý vật tư tiêu hao, nhập/xuất kho vật tư, kiểm kê kho — theo luồng kho chuẩn (nhập → xuất → tồn → kiểm kê).',
  unlock:
    'Cần chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint kho vào Herp.API 5336; một số dữ liệu cần thêm JWT BaseAPI.',
  actions: [
    'Tra cứu tồn kho vật tư',
    'Nhập kho vật tư',
    'Xuất kho vật tư',
    'Kiểm kê kho',
    'Quét mã vật tư (camera)',
  ],
};
