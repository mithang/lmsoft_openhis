import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /duoc-khoa — Dược khoa / Kho thuốc khoa.
 * Gốc .NET: PharmacyDrugStorageController (37 action) — StockInventoryV3, HandOutMedicine, DeptMedicineApplySend/Return

 */
export default async function PharmacyDrugStoragePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Dược khoa / Kho thuốc khoa</h1>
      <p className="mt-1 text-sm text-slate-600">
        Kho thuốc tại khoa: tồn kho khoa, lĩnh thuốc, trả thuốc và kiểm kê tại chỗ.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — PharmacyDrugStorageDmnService (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc. Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả số liệu giả.'
        fields={[
          { name: 'ypCode', label: 'Mã thuốc (ypCode)', placeholder: 'Mã thuốc tra cứu' },
          { name: 'fybm', label: 'Mã dược (fybm)', placeholder: 'Mã dược / kho khoa' },
          { name: 'keyword', label: 'Từ khóa (keyword)', placeholder: 'Tên thuốc / mã vạch' },
        ]}
        submitLabel='Tìm thuốc trong kho khoa'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — PharmacyDrugStorageDmnService (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}
