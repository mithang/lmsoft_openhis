/**
 * Shell module MRMS — Quản lý hồ sơ (portal .NET 5232, MRMS.API 5332).
 * Trạng thái: SHELL — chỉ có mô tả + lý do chặn, chưa có dữ liệu nghiệp vụ thật.
 * MRMS.API 5332 đã có endpoint parity (dot-153) nhưng cần token; app mobile
 * chưa có token riêng (F-API-01). Không mock hồ sơ.
 */
import type { FeatureModule } from '../../lib/modules';

export const mrmsModule: FeatureModule = {
  id: 'mrms',
  name: 'Quản lý hồ sơ (MRMS)',
  shortName: 'MRMS',
  dotNetPort: 5232,
  apiPort: 5332,
  status: 'SHELL',
  blockedKind: 'BLOCKED-MOBILE-TOKEN',
  summary:
    'Tiếp nhận, lưu trữ, tra cứu và mượn/trả hồ sơ bệnh án — theo luồng hồ sơ chuẩn (tiếp nhận → lưu trữ → tra cứu → mượn/trả).',
  unlock:
    'Hệ thống gốc đã có kết nối tương đương; ứng dụng di động cần mã truy cập riêng (quyết F-API-01) mới gọi được dữ liệu nghiệp vụ.',
  actions: [
    'Tra cứu hồ sơ',
    'Tiếp nhận hồ sơ',
    'Mượn / trả hồ sơ',
    'Thống kê hồ sơ',
  ],
};
