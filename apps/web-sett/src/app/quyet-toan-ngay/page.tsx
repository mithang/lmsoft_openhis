import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /quyet-toan-ngay — Quyết toán ngày.
 * Gốc .NET: DaySettleController.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quyết toán ngày</h1>
      <p className="mt-1 text-sm text-slate-600">Quyết toán ngày / đối soát thu chi trong ngày (DaySettle).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB Sett nội bộ — DaySettle (quyết toán ngày) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
      />
      <BlockedActionForm
        fields={[{"name": "jsrq", "label": "Ngày quyết toán (jsrq)", "type": "date"}, {"name": "jzzt", "label": "Trạng thái quyết toán (jzzt)", "type": "text"}]}
        submitLabel="Quyết toán ngày"
        kind="BLOCKED-NO-API"
        endpoint="DB Sett nội bộ — DaySettle (quyết toán ngày) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
