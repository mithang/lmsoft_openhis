import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /cap-phat-khoa — Cấp phát cho khoa.
 * Gốc .NET: Areas/OutOrInStoredManage DeliveryToDepartmentController (1 action) + PharmacyDrugStorage (37 action); DrugStorageController.HandOutMedicine / HandOutMedicineByRequest

 */
export default async function DeliveryDeptPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cấp phát cho khoa</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cấp phát thuốc từ kho dược cho các khoa: theo yêu cầu lĩnh thuốc đã duyệt của từng khoa.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — DrugStorageDmnService.HandOutMedicine (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc. Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả phiếu giả.'
        fields={[
          { name: 'fybm', label: 'Mã dược / khoa nhận (fybm)', placeholder: 'Mã dược nhận thuốc' },
          { name: 'djh', label: 'Số chứng từ (djh)', placeholder: 'Số phiếu cấp phát' },
          { name: 'kssj', label: 'Từ ngày (kssj)', placeholder: '' },
          { name: 'jssj', label: 'Đến ngày (jssj)', placeholder: '' },
        ]}
        submitLabel='Tìm phiếu cấp phát'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — DrugStorageDmnService.HandOutMedicine (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}
