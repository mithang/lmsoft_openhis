import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /linh-thuoc — Yêu cầu lĩnh thuốc.
 * Gốc .NET: PharmacyController (9 action) — RequisitionForm / SubmitRequisition(sldh, fybmCode, slmxList) / RequisitionGridJson(sldh, slbm, ckbm, ffzt)

 */
export default async function RequisitionPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Yêu cầu lĩnh thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Yêu cầu lĩnh thuốc của khoa: lập đơn lĩnh, gửi duyệt và theo dõi trạng thái phát (ffzt).
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — PharmacyController.SubmitRequisition (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc của RequisitionGridJson. Bấm lưu khi chưa mở khóa chỉ hiện trạng thái chặn — không ghi đơn giả.'
        fields={[
          { name: 'sldh', label: 'Số đơn lĩnh (sldh)', placeholder: 'Số đơn yêu cầu lĩnh' },
          { name: 'slbm', label: 'Mã khoa lĩnh (slbm)', placeholder: 'Mã khoa / bộ môn' },
          { name: 'fybm', label: 'Mã dược cấp (fybm)', placeholder: 'Mã dược cấp thuốc' },
          { name: 'ffzt', label: 'Trạng thái phát (ffzt)', placeholder: '' },
        ]}
        submitLabel='Tìm đơn lĩnh thuốc'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — PharmacyController.SubmitRequisition (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}
