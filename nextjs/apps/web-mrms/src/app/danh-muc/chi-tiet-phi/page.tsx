import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc/chi-tiet-phi — Chi tiết phí (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: DB MRMS nội bộ (MrFeeRelDmnService / MrFeeRepo — chỉ MRMS Web 5232 đọc/ghi được) — BLOCKED-NO-API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chi tiết phí</h1>
      <p className="mt-1 text-sm text-slate-600">Chi tiết phí theo loại phí (MrFeeItem — getFeeTree / GetPagintionListById / GetPagintionItem / Save).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chi tiết phí chưa kết nối được"
        endpoint="DB MRMS nội bộ (MrFeeRelDmnService / MrFeeRepo — chỉ MRMS Web 5232 đọc/ghi được)"
        unlock="Chạy lại MRMS Web 5232 (quyết RAM/shed) hoặc thêm endpoint danh mục vào MRMS.API 5332."
      />

    </Shell>
  );
}
