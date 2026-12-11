import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /don-hang — Đơn hàng / Yêu cầu.
 * Gốc .NET: Areas/BillManage ApplyBillController (7 action) + Areas/OutOrInStoredManage ApplyController (1 action); PharmacyController.RequisitionForm / RequisitionGridJson(sldh, slbm, ckbm, ffzt)

 */
export default async function ApplyBillPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đơn hàng / Yêu cầu</h1>
      <p className="mt-1 text-sm text-slate-600">
        Đơn yêu cầu lĩnh / đặt thuốc của khoa: lập yêu cầu, duyệt và theo dõi trạng thái phát.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — RequisitionGridJson / ApplyBill (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc của RequisitionGridJson. Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả đơn giả.'
        fields={[
          { name: 'sldh', label: 'Số đơn yêu cầu (sldh)', placeholder: 'Số đơn lĩnh thuốc' },
          { name: 'slbm', label: 'Mã khoa yêu cầu (slbm)', placeholder: 'Mã khoa / bộ môn' },
          { name: 'kssj', label: 'Từ ngày (kssj)', placeholder: '' },
          { name: 'jssj', label: 'Đến ngày (jssj)', placeholder: '' },
        ]}
        submitLabel='Tìm đơn yêu cầu'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — RequisitionGridJson / ApplyBill (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}
