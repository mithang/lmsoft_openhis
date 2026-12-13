import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /bao-cao-thang — Báo cáo tháng.
 * Gốc .NET: ReportController.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Báo cáo tháng</h1>
      <p className="mt-1 text-sm text-slate-600">Báo cáo tháng viện phí: dữ liệu thời gian thực, xác nhận, nộp báo cáo (MonthReport).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB Sett nội bộ — Report.MonthReport (báo cáo tháng) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
      />
      <BlockedActionForm
        fields={[{"name": "year", "label": "Năm (year)", "type": "text"}, {"name": "month", "label": "Tháng (month)", "type": "text"}]}
        submitLabel="Xem báo cáo tháng"
        kind="BLOCKED-NO-API"
        endpoint="DB Sett nội bộ — Report.MonthReport (báo cáo tháng) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
