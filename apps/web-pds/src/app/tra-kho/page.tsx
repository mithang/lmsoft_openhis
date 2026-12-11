import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tra-kho — Trả lại kho.
 * Gốc .NET: Areas/OutOrInStoredManage ReturnInwardController (1 action); HospitalizationPharmacy ExecuteReturnDrug / GetReturnDrugDetail

 */
export default async function ReturnInwardPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Trả lại kho</h1>
      <p className="mt-1 text-sm text-slate-600">
        Trả thuốc lại kho: khoa trả thuốc chưa dùng, thuốc trả sau phát — xác nhận và cập nhật tồn kho.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — ReturnInward / ExecuteReturnDrug (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc. Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả phiếu giả.'
        fields={[
          { name: 'djh', label: 'Số chứng từ (djh)', placeholder: 'Số phiếu trả kho' },
          { name: 'fybm', label: 'Mã dược (fybm)', placeholder: 'Mã dược trả thuốc' },
          { name: 'kssj', label: 'Từ ngày (kssj)', placeholder: '' },
          { name: 'jssj', label: 'Đến ngày (jssj)', placeholder: '' },
        ]}
        submitLabel='Tìm phiếu trả kho'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — ReturnInward / ExecuteReturnDrug (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}
