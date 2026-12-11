import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /phat-thuoc-noi-tru — Phát thuốc nội trú.
 * Gốc .NET: HospitalizationPharmacyController (40 action) — DispenseIndex / DispensingDrugs / GetZycfGridJson; Views/HospitalizationPharmacy (11 view)

 */
export default async function DispenseInPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phát thuốc nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">
        Phát thuốc nội trú: phát thuốc theo y lệnh (zyh), lĩnh thuốc khoa, trả thuốc và tra cứu đơn thuốc nội trú.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — HospitalizationPharmacy.DispensingDrugs / GetZycfGridJson (chỉ PDS Web 5237 đọc được); PDS.API ZYTYInterface cần token Redis"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc (zyh/xm/yfbm). Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả đơn giả.'
        fields={[
          { name: 'zyh', label: 'Số nhập viện (zyh)', placeholder: 'Số nhập viện bệnh nhân' },
          { name: 'xm', label: 'Tên bệnh nhân (xm)', placeholder: 'Họ tên bệnh nhân' },
          { name: 'yfbm', label: 'Mã dược (yfbm)', placeholder: 'Mã dược phát thuốc' },
          { name: 'kssj', label: 'Từ ngày (kssj)', placeholder: '' },
          { name: 'jssj', label: 'Đến ngày (jssj)', placeholder: '' },
        ]}
        submitLabel='Tìm đơn thuốc nội trú'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — HospitalizationPharmacy.DispensingDrugs / GetZycfGridJson (chỉ PDS Web 5237 đọc được); PDS.API ZYTYInterface cần token Redis"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}
