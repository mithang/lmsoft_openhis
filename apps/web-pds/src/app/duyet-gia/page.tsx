import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /duyet-gia — Duyệt điều chỉnh giá.
 * Gốc .NET: DrugStorageController.PriceAdjustmentRequest / PriceAdjustmentApproval / PriceAdjustmentHistory; SubmitRequuest(ypCode, pfj, lsj, ypfj, ylsj, tzwj, zxsj); MedicineAdjustPriceApproval(ypCodeStr, operationType)

 * LƯU Ý LOOP-1000 K26-D1 (deferred): header trang duyệt giá bị clip trên code user đã sửa — không tự sửa ở vòng này, chờ quyết.
 */
export default async function PriceApprovalPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Duyệt điều chỉnh giá</h1>
      <p className="mt-1 text-sm text-slate-600">
        Duyệt điều chỉnh giá thuốc: giá bán buôn (pfj), giá bán lẻ (lsj), trạng thái duyệt (shzt) và lịch sử điều chỉnh.
      </p>
      <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Lưu ý LOOP-1000 K26-D1 (deferred): tiêu đề trang duyệt giá bị clip trên phần code user đã sửa — vòng này không tự sửa, chờ quyết định.</p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — DrugStorageController.PriceAdjustmentApproval (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc. Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả yêu cầu giả.'
        fields={[
          { name: 'ypCode', label: 'Mã thuốc (ypCode)', placeholder: 'Mã thuốc điều chỉnh giá' },
          { name: 'shzt', label: 'Trạng thái duyệt (shzt)', placeholder: '0 chờ duyệt / 1 đã duyệt…' },
          { name: 'kssj', label: 'Từ ngày (kssj)', placeholder: '' },
          { name: 'jssj', label: 'Đến ngày (jssj)', placeholder: '' },
        ]}
        submitLabel='Tìm yêu cầu điều chỉnh giá'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — DrugStorageController.PriceAdjustmentApproval (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}
