import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /phi-mo — Báo cáo phí mổ.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function FeeReportPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Báo cáo phí mổ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Báo cáo phí mổ (OpFeeReport): báo cáo qua Report Server — phí theo ca mổ, theo khoa và theo thời gian. Báo cáo cần Report Server đang chạy và dữ liệu phí thật từ DB OR.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="ReportServer.HOST + DB OR nội bộ (chỉ OR Web 5231 đọc được)"
        unlock="Chạy lại OR Web 5231 + Report Server, hoặc thêm endpoint báo cáo vào OR.API 5331."
      />
      <p className="mt-4 text-sm text-slate-600">
        Trang này là khung xem báo cáo của Report Server — không có form nhập riêng. Khi Report Server
        và OR Web mở khóa, báo cáo phí thật sẽ hiển thị tại đây.
      </p>

    </Shell>
  );
}
