import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /chuyen-kho — Chuyển kho.
 * Gốc .NET: Areas/OutOrInStoredManage TransferController (9 action)

 */
export default async function TransferPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chuyển kho</h1>
      <p className="mt-1 text-sm text-slate-600">
        Chuyển thuốc giữa các kho: kho chuyển (ckbm) sang kho nhận (rkbm), ghi nhận tồn kho hai đầu.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — Transfer (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc. Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả phiếu giả.'
        fields={[
          { name: 'ckbm', label: 'Kho chuyển (ckbm)', placeholder: 'Mã kho xuất' },
          { name: 'rkbm', label: 'Kho nhận (rkbm)', placeholder: 'Mã kho nhập' },
          { name: 'djh', label: 'Số chứng từ (djh)', placeholder: 'Số phiếu chuyển kho' },
          { name: 'kssj', label: 'Từ ngày (kssj)', placeholder: '' },
          { name: 'jssj', label: 'Đến ngày (jssj)', placeholder: '' },
        ]}
        submitLabel='Tìm phiếu chuyển kho'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — Transfer (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}
