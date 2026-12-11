import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tra-nha-cung-cap — Trả hàng nhà cung cấp.
 * Gốc .NET: Areas/OutOrInStoredManage ReturnInwardToGysController (1 action) + DrugStorageController.ConfirmationOfReturn

 */
export default async function ReturnSupplierPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Trả hàng nhà cung cấp</h1>
      <p className="mt-1 text-sm text-slate-600">
        Trả thuốc lại cho nhà cung cấp: thuốc lỗi, thuốc quá hạn hoặc nhập thừa — xác nhận trả hàng.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — ReturnInwardToGys / ConfirmationOfReturn (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc. Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả phiếu giả.'
        fields={[
          { name: 'djh', label: 'Số chứng từ (djh)', placeholder: 'Số phiếu trả hàng' },
          { name: 'gysCode', label: 'Mã nhà cung cấp (gysCode)', placeholder: 'Mã nhà cung cấp' },
          { name: 'kssj', label: 'Từ ngày (kssj)', placeholder: '' },
          { name: 'jssj', label: 'Đến ngày (jssj)', placeholder: '' },
        ]}
        submitLabel='Tìm phiếu trả hàng'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — ReturnInwardToGys / ConfirmationOfReturn (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}
