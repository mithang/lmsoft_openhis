import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { DrugSearch } from '@/components/DrugSearch';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /ton-kho — Tồn kho thuốc.
 * Gốc .NET: DrugStorageController (54 action) — GetYpKcslAndYpdw(ypCode, fybm), InStorage/OutStorage, StockCarryDown; Views/DrugStorage (17 view)

 */
export default async function StockPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tồn kho thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tồn kho thuốc toàn viện: số lượng tồn (kcsl) theo thuốc và dược, lô và hạn dùng. Dùng khung tìm kiếm dưới đây — kết quả thật chỉ về khi mở khóa.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — DrugStorageApp.GetYpKcslAndYpdw (chỉ PDS Web 5237 đọc được); PDS.API api/Stock/Query cần token Redis"
        unlock="Chạy lại PDS Web 5237 (quyết RAM/shed) hoặc thêm endpoint dược vào PDS.API 5337."
      />
      <DrugSearch />

    </Shell>
  );
}
