import Link from 'next/link';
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
        Phát thuốc ngoại trú: đơn thuốc chờ phát, kiểm tra đơn (cfh), phát thuốc và cập nhật trạng thái phát (fyzt). Endpoint OutpatientPharmacy chưa port sang API parity nên mục này vẫn chặn — ghi rõ lý do dưới đây.
      </p>

      <div data-testid="drug-usage-link-panel" className="mt-4 rounded-lg border border-teal-200 bg-teal-50 p-4">
        <p className="text-sm font-medium text-teal-900">
          Tra cứu cách dùng thuốc (từ điển danh mục, dữ liệu thật — dùng được ngay)
        </p>
        <p className="mt-1 text-sm text-slate-600">
          Gõ tên cách dùng (ví dụ “Sac truoc”) để xem cách dùng và dạng bào chế đi kèm, rồi bấm “Chép
          mã” để chép mã <code>yfCode</code> vào ô nhập. Chỉ là từ điển tham chiếu — không phải đơn
          thuốc của bệnh nhân, không liều/tác dụng phụ, không thay thế màn hình phát thuốc dưới đây.
        </p>
        <Link
          href="/tra-cuu-cach-dung-thuoc"
          className="mt-2 inline-flex min-h-[44px] items-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          Mở tra cứu cách dùng thuốc
        </Link>
      </div>

      <BlockedPanel
        kind="BLOCKED-JWT"
        title="Chưa tải được dữ liệu"
        endpoint="OutpatientPharmacy/WaitingDispenseMedicineQuery / GetcfInfoBycfnm / Updatefyzt — endpoint chưa port sang PDS.API parity/Sett.API cho BFF"
        unlock="Port endpoint OutpatientPharmacy sang API parity (kèm quyết token/F-API-01 localhost-trust) rồi mới nối phát thuốc ngoại trú; không giả lập đơn chờ phát."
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
        endpoint="OutpatientPharmacy/WaitingDispenseMedicineQuery / GetcfInfoBycfnm / Updatefyzt — endpoint chưa port sang PDS.API parity/Sett.API cho BFF"
        unlock="Port endpoint OutpatientPharmacy sang API parity (kèm quyết token/F-API-01 localhost-trust) rồi mới nối phát thuốc ngoại trú; không giả lập đơn chờ phát."
      />

    </Shell>
  );
}
