import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /kiem-ke — Kiểm kê kho.
 * Gốc .NET: PharmacyDrugStorageController.StockInventoryV3 (view trả về nhưng không có file .cshtml tương ứng — xem ROUTE-INVENTORY.md §3)

 * LƯU Ý LOOP-1000 K37-D1 (deferred): lưới chi tiết kiểm kê bị squeeze trên mobile — cần fix ở tầng JS khi mở khóa, không tự sửa ở vòng này.
 */
export default async function InventoryPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Kiểm kê kho</h1>
      <p className="mt-1 text-sm text-slate-600">
        Kiểm kê kho định kỳ: đối chiếu tồn thực tế với sổ sách, ghi nhận chênh lệch và xử lý thừa/thiếu.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — PharmacyDrugStorageDmnService.StockInventoryV3 (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc. Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả đợt kiểm kê giả.'
        fields={[
          { name: 'fybm', label: 'Mã dược kiểm kê (fybm)', placeholder: 'Mã dược / kho kiểm kê' },
          { name: 'kssj', label: 'Từ ngày (kssj)', placeholder: '' },
          { name: 'jssj', label: 'Đến ngày (jssj)', placeholder: '' },
        ]}
        submitLabel='Tìm đợt kiểm kê'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — PharmacyDrugStorageDmnService.StockInventoryV3 (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}
