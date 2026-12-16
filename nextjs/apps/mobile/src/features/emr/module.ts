/**
 * Shell module EMR — Bệnh án điện tử (portal .NET 5235, EMR.API 5335).
 * Trạng thái: SHELL — chỉ có mô tả + lý do chặn, chưa có dữ liệu nghiệp vụ thật.
 * EMR.API 5335 đã có endpoint parity (dot-144/145) nhưng cần token mobile.
 * 8 template EMR là HARD-BAN trong toàn chương trình (giữ nguyên template,
 * không migrate) — module này không động tới template. Không mock bệnh án.
 */
import type { FeatureModule } from '../../lib/modules';

export const emrModule: FeatureModule = {
  id: 'emr',
  name: 'Bệnh án điện tử (EMR)',
  shortName: 'EMR',
  dotNetPort: 5235,
  apiPort: 5335,
  status: 'SHELL',
  blockedKind: 'BLOCKED-MOBILE-TOKEN',
  summary:
    'Xem bệnh án nội trú, ghi chép điều dưỡng, xem y lệnh — theo luồng bệnh án chuẩn (nhập viện → điều trị → ra viện). Không bao gồm 8 template EMR hard-ban.',
  unlock:
    'JWT web đã mở qua BFF máy chủ; app mobile cần token riêng (quyết F-API-01) và EMR.API cho dữ liệu bệnh án.',
  actions: [
    'Xem bệnh án nội trú',
    'Nhập điều dưỡng',
    'Xem y lệnh',
    'Xem kết quả cận lâm sàng',
  ],
};
