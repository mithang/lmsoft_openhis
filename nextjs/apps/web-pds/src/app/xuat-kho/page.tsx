import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /xuat-kho — Xuất kho trực tiếp.
 * Gốc .NET: Areas/OutOrInStoredManage DeliveryDirectController (4 action); DrugStorageController.OutStorage + SaveOutStorageInfo

 */
export default async function DeliveryDirectPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Xuất kho trực tiếp</h1>
      <p className="mt-1 text-sm text-slate-600">
        Xuất kho trực tiếp: xuất thuốc khỏi kho theo phiếu xuất, ghi nhận số lượng và lô xuất.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — DrugStorageDmnService.SaveOutStorageInfo (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc. Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả phiếu giả.'
        fields={[
          { name: 'djh', label: 'Số chứng từ (djh)', placeholder: 'Số phiếu xuất kho' },
          { name: 'fph', label: 'Số hóa đơn (fph)', placeholder: 'Số hóa đơn kèm theo' },
          { name: 'kssj', label: 'Từ ngày (kssj)', placeholder: '' },
          { name: 'jssj', label: 'Đến ngày (jssj)', placeholder: '' },
        ]}
        submitLabel='Tìm phiếu xuất kho'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — DrugStorageDmnService.SaveOutStorageInfo (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}
