/**
 * Shell module EMR — Bệnh án điện tử (portal .NET 5235, EMR.API 5335).
 * Trạng thái: SHELL — chỉ có mô tả + lý do chặn, chưa có dữ liệu nghiệp vụ thật.
 * Dữ liệu bệnh án cần JWT (central API) hoặc EMR Web 5235 đang shed.
 * 8 template EMR là HARD-BAN trong toàn chương trình (giữ nguyên template,
 * không migrate) — module này không động tới template. Không mock bệnh án.
 */
import type { FeatureModule } from '../../lib/modules.js';

export const emrModule: FeatureModule = {
  id: 'emr',
  name: 'Bệnh án điện tử (EMR)',
  shortName: 'EMR',
  dotNetPort: 5235,
  apiPort: 5335,
  status: 'SHELL',
  blockedKind: 'BLOCKED-JWT',
  summary:
    'Xem bệnh án nội trú, ghi chép điều dưỡng, xem y lệnh — theo luồng bệnh án chuẩn (nhập viện → điều trị → ra viện). Không bao gồm 8 template EMR hard-ban.',
  unlock:
    'Cần JWT BaseAPI (user quyết credential app nội bộ + chạy lại AuthCenter 8015/8016) và chạy lại EMR Web 5235 / EMR.API 5335.',
  actions: [
    'Xem bệnh án nội trú',
    'Nhập điều dưỡng',
    'Xem y lệnh',
    'Xem kết quả cận lâm sàng',
  ],
};
