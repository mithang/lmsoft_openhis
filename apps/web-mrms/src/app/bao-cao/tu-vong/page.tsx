import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';
import { BlockedActionForm } from '@/components/BlockedActionForm';

export const dynamic = 'force-dynamic';

/**
 * /bao-cao/tu-vong — Sổ đăng ký tử vong (.NET: xem ROUTE-INVENTORY.md).
 * Dữ liệu: Report server ngoài (ReportUrl + ReportServer.HOST, nhúng iframe theo tempCode) — chưa có cấu hình trong Next.js — BLOCKED-NO-API.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Sổ đăng ký tử vong</h1>
      <p className="mt-1 text-sm text-slate-600">Sổ đăng ký tử vong (DeathReport) — lọc theo ngày xuất viện rồi xem báo cáo qua report server ngoài.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Sổ đăng ký tử vong chưa kết nối được"
        endpoint="Report server ngoài (ReportUrl + ReportServer.HOST, nhúng iframe theo tempCode) — chưa có cấu hình trong Next.js"
        unlock="Cấu hình ReportUrl/ReportServer.HOST + orgId cho portal Next.js, hoặc thêm endpoint báo cáo vào MRMS.API 5332."
      />
      <BlockedActionForm
        fields={[
          { name: 'ksrq', label: 'Từ ngày (ksrq)', type: 'date' },
          { name: 'jsrq', label: 'Đến ngày (jsrq)', type: 'date' },
        ]}
        submitLabel="Truy vấn"
        kind="BLOCKED-NO-API"
        endpoint="Report server ngoài (ReportUrl + ReportServer.HOST, nhúng iframe theo tempCode) — chưa có cấu hình trong Next.js"
        unlock="Cấu hình ReportUrl/ReportServer.HOST + orgId cho portal Next.js, hoặc thêm endpoint báo cáo vào MRMS.API 5332."
        hint="Đúng 2 trường ngày của view gốc (ksrq/jsrq) + nút “Truy vấn”. Bấm chỉ hiển thị trạng thái chặn thật — không nhúng iframe giả."
      />
    </Shell>
  );
}
