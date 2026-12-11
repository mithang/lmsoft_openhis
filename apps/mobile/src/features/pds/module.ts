/**
 * Shell module PDS — Dược (portal .NET 5237, PDS.API 5337).
 * Trạng thái: SHELL — chỉ có mô tả + lý do chặn, chưa có dữ liệu nghiệp vụ thật.
 * Dữ liệu dược (tồn kho, nhập/xuất, phát thuốc) nằm ở DB PDS nội bộ / PDS.API,
 * cần JWT hoặc endpoint riêng — chưa mở (xem docs/limitations.md).
 * Tra cứu cách dùng thuốc / dạng bào chế (AllowAnonymous) nằm ở tab "Tra cứu thuốc",
 * không phải module này. Không mock thuốc, không mock tồn kho.
 */
import type { FeatureModule } from '../../lib/modules.js';

export const pdsModule: FeatureModule = {
  id: 'pds',
  name: 'Dược (PDS)',
  shortName: 'PDS',
  dotNetPort: 5237,
  apiPort: 5337,
  status: 'SHELL',
  blockedKind: 'BLOCKED-NO-API',
  summary:
    'Nhập/xuất/tồn thuốc, phát thuốc cho bệnh nhân, kiểm kê — theo luồng dược chuẩn (nhập kho → cấp phát → tồn → kiểm kê).',
  unlock:
    'Cần chạy lại PDS Web 5237 / PDS.API 5337 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API; một số dữ liệu cần thêm JWT BaseAPI.',
  actions: [
    'Tra cứu tồn kho thuốc',
    'Nhập kho',
    'Xuất kho / phát thuốc',
    'Kiểm kê',
    'Quét mã thuốc (camera)',
  ],
};
