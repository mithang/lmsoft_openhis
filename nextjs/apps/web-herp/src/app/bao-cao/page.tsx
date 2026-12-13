import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /bao-cao — Báo cáo (ReportController.Index / PrintReport).
 * HARD-BAN: 13 báo cáo SSRS (.rdl) gốc không có bản .NET Core — bản .NET cũng
 * chỉ hiển thị thông báo thay vì dữ liệu. Không làm lại, không bịa số liệu.
 */
export default async function BaoCaoPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Báo cáo</h1>
      <p className="mt-1 text-sm text-slate-600">
        Báo cáo vật tư – kho của bản gốc chạy bằng SSRS (StockInventory, ProfitAndLoss, PSIStatistics, WarehouseStorageQuery…). Các báo cáo này không có bản tương đương trên .NET Core.
      </p>
      <BlockedPanel
        kind="HARD-BAN"
        title="Báo cáo chưa làm được ở bản gốc"
        endpoint="ReportController.Index / PrintReport — 13 báo cáo .rdl gốc, không có bản .NET Core"
        unlock="Không mở: cần làm lại báo cáo bằng công cụ báo cáo mới (hạng mục riêng, không giả dữ liệu)."
      />
    </Shell>
  );
}
