/**
 * Shell module MRMS — Quản lý hồ sơ (portal .NET 5232, MRMS.API 5332).
 * Trạng thái: SHELL — chỉ có mô tả + lý do chặn, chưa có dữ liệu nghiệp vụ thật.
 * Dữ liệu hồ sơ nằm ở DB MRMS nội bộ, chỉ MRMS Web 5232 đọc được (đang shed);
 * MRMS.API không có endpoint hồ sơ. Không mock hồ sơ.
 */
import type { FeatureModule } from '../../lib/modules.js';

export const mrmsModule: FeatureModule = {
  id: 'mrms',
  name: 'Quản lý hồ sơ (MRMS)',
  shortName: 'MRMS',
  dotNetPort: 5232,
  apiPort: 5332,
  status: 'SHELL',
  blockedKind: 'BLOCKED-NO-API',
  summary:
    'Tiếp nhận, lưu trữ, tra cứu và mượn/trả hồ sơ bệnh án — theo luồng hồ sơ chuẩn (tiếp nhận → lưu trữ → tra cứu → mượn/trả).',
  unlock:
    'Cần chạy lại MRMS Web 5232 / MRMS.API 5332 (quyết RAM/shed) hoặc thêm endpoint hồ sơ vào MRMS.API 5332.',
  actions: [
    'Tra cứu hồ sơ',
    'Tiếp nhận hồ sơ',
    'Mượn / trả hồ sơ',
    'Thống kê hồ sơ',
  ],
};
