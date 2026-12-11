import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /phat-thuoc-ngoai-tru — Phát thuốc ngoại trú.
 * Gốc .NET: OutPatientPharmacyController (61 action) — WaitingDispenseMedicineQuery / GetcfInfoBycfnm / Updatefyzt qua SiteSettAPIHelper → Sett.API; Views/OutPatientPharmacy (14 view)

 */
export default async function DispenseOutPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phát thuốc ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">
        Phát thuốc ngoại trú: đơn thuốc chờ phát, kiểm tra đơn (cfh), phát thuốc và cập nhật trạng thái phát (fyzt). Dữ liệu qua Sett.API — cần token Sett.API.
      </p>

      <BlockedPanel
        kind="BLOCKED-JWT"
        title="Chưa tải được dữ liệu"
        endpoint="Sett.API api/OutpatientPharmacy/WaitingDispenseMedicineQuery (qua SiteSettAPIHelper — cần token Sett.API)"
        unlock="Cần token Sett.API: GetTokenFromApi (quyết F-API-01 localhost-trust đang chờ user) + Sett.API 7002 đang chạy."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc (cfh/xm/mzh). Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả đơn giả. Cách dùng thuốc tham chiếu ở dashboard vẫn dùng được (AllowAnonymous).'
        fields={[
          { name: 'cfh', label: 'Số đơn thuốc (cfh)', placeholder: 'Số đơn thuốc ngoại trú' },
          { name: 'xm', label: 'Tên bệnh nhân (xm)', placeholder: 'Họ tên bệnh nhân' },
          { name: 'mzh', label: 'Số khám (mzh)', placeholder: 'Số khám bệnh' },
          { name: 'kssj', label: 'Từ ngày (kssj)', placeholder: '' },
          { name: 'jssj', label: 'Đến ngày (jssj)', placeholder: '' },
        ]}
        submitLabel='Tìm đơn thuốc chờ phát'
        kind="BLOCKED-JWT"
        endpoint="Sett.API api/OutpatientPharmacy/WaitingDispenseMedicineQuery (qua SiteSettAPIHelper — cần token Sett.API)"
        unlock="Cần token Sett.API: GetTokenFromApi (quyết F-API-01 localhost-trust đang chờ user) + Sett.API 7002 đang chạy."
      />

    </Shell>
  );
}
