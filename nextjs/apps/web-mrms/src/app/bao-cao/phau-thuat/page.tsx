import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BridgePanel } from '@/components/BridgePanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /bao-cao/phau-thuat — Báo cáo phẫu thuật (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: Report server ngoài (ReportUrl + ReportServer.HOST, nhúng iframe theo tempCode) — chưa có cấu hình trong Next.js — BLOCKED-NO-API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Báo cáo phẫu thuật</h1>
      <p className="mt-1 text-sm text-slate-600">Báo cáo phẫu thuật (OperationReport) — qua report server ngoài.</p>
      <BridgePanel route="/bao-cao/phau-thuat" />
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Báo cáo phẫu thuật chưa kết nối được"
        endpoint="Report server ngoài (ReportUrl + ReportServer.HOST, nhúng iframe theo tempCode) — chưa có cấu hình trong Next.js"
        unlock="Cấu hình ReportUrl/ReportServer.HOST + orgId cho portal Next.js, hoặc thêm endpoint báo cáo vào MRMS.API 5332."
      />

    </Shell>
  );
}
