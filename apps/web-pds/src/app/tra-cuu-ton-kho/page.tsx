import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tra-cuu-ton-kho — Tra cứu tồn kho.
 * Gốc .NET: Areas/StorageManage DrugStockSearchController (17 action)

 */
export default async function DrugStockSearchPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tra cứu tồn kho</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tra cứu tồn kho nhanh: tìm thuốc theo mã/tên và xem tồn tại từng dược.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — DrugStockSearch (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc. Bấm tra cứu khi chưa mở khóa chỉ hiện trạng thái chặn — không trả số tồn giả.'
        fields={[
          { name: 'ypCode', label: 'Mã thuốc (ypCode)', placeholder: 'Mã thuốc tra cứu' },
          { name: 'keyword', label: 'Từ khóa (keyword)', placeholder: 'Tên thuốc / mã vạch' },
          { name: 'fybm', label: 'Mã dược (fybm)', placeholder: 'Mã dược / kho' },
        ]}
        submitLabel='Tra cứu tồn kho'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — DrugStockSearch (chỉ PDS Web 5237 đọc được)"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />

    </Shell>
  );
}
