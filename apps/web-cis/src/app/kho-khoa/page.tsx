import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /kho-khoa — Kho khoa / Vật tư khoa.
 * Gốc .NET: DepartmentSuppliesController (15 action) + StockInventoryController (9) + StockCarryOverController (5) + ProfitAndLossController (11)
 */
export default async function KhoKhoaPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Kho khoa / Vật tư khoa</h1>
      <p className="mt-1 text-sm text-slate-600">Vật tư khoa (DepartmentSupplies), kiểm kê kho khoa (StockInventory), kết chuyển (StockCarryOver), lãi lỗ (ProfitAndLoss).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — DepartmentSupplies / StockInventory / StockCarryOver / ProfitAndLoss (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "kf", "label": "Kho (kf)", "type": "text"}, {"name": "productCode", "label": "Mã vật tư (productCode)", "type": "text"}]}
        submitLabel="Tra cứu tồn kho khoa"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — DepartmentSupplies / StockInventory / StockCarryOver / ProfitAndLoss (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
