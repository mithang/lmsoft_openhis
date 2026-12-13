import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tra-cuu-quyet-toan — Tra cứu quyết toán.
 * Gốc .NET: QueryForSettleController.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tra cứu quyết toán</h1>
      <p className="mt-1 text-sm text-slate-600">Tra cứu quyết toán viện phí (QueryForSettle).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB Sett nội bộ — QueryForSettle (tra cứu quyết toán) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
      />
      <BlockedActionForm
        fields={[{"name": "mzh", "label": "Số khám bệnh (mzh)", "type": "text"}, {"name": "ksrq", "label": "Từ ngày (ksrq)", "type": "date"}, {"name": "jsrq", "label": "Đến ngày (jsrq)", "type": "date"}, {"name": "jszt", "label": "Trạng thái quyết toán (jszt)", "type": "text"}]}
        submitLabel="Tra cứu"
        kind="BLOCKED-NO-API"
        endpoint="DB Sett nội bộ — QueryForSettle (tra cứu quyết toán) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
