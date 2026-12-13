import Link from 'next/link';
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
