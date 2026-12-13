import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /bao-cao/bao-cao/in-trang-dau — In trang đầu bệnh án (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: Report server ngoài (ReportUrl + ReportServer.HOST, nhúng iframe theo tempCode) — chưa có cấu hình trong Next.js — BLOCKED-NO-API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">In trang đầu bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">In trang đầu bệnh án EMR (EMRBasyPrintReport) — qua report server ngoài.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="In trang đầu bệnh án chưa kết nối được"
        endpoint="Report server ngoài (ReportUrl + ReportServer.HOST, nhúng iframe theo tempCode) — chưa có cấu hình trong Next.js"
        unlock="Cấu hình ReportUrl/ReportServer.HOST + orgId cho portal Next.js, hoặc thêm endpoint báo cáo vào MRMS.API 5332."
      />

    </Shell>
  );
}
