import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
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
      <CisWorkspace slug="kho-khoa" />
    </Shell>
  );
}
