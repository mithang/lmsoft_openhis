import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BridgePanel } from '@/components/BridgePanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /bao-cao/noi-tru/thong-ke-nam-vien — Thống kê nằm viện (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: Report server ngoài (ReportUrl + ReportServer.HOST, nhúng iframe theo tempCode) — chưa có cấu hình trong Next.js — BLOCKED-NO-API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thống kê nằm viện</h1>
      <p className="mt-1 text-sm text-slate-600">Thống kê nằm viện (Hospitalizationstatistics) — qua report server ngoài.</p>
      <BridgePanel route="/bao-cao/noi-tru/thong-ke-nam-vien" />
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Thống kê nằm viện chưa kết nối được"
        endpoint="Report server ngoài (ReportUrl + ReportServer.HOST, nhúng iframe theo tempCode) — chưa có cấu hình trong Next.js"
        unlock="Cấu hình ReportUrl/ReportServer.HOST + orgId cho portal Next.js, hoặc thêm endpoint báo cáo vào MRMS.API 5332."
      />

    </Shell>
  );
}
