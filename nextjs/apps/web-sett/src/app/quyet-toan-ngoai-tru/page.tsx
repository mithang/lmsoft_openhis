import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /quyet-toan-ngoai-tru — Quyết toán ngoại trú.
 * Gốc .NET: OutpatientAccountingController.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quyết toán ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">Quyết toán / đối soát thu phí ngoại trú theo ngày (OutpatientAccounting).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB Sett nội bộ — OutpatientAccounting (quyết toán ngoại trú) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
      />
      <BlockedActionForm
        fields={[{"name": "ksrq", "label": "Từ ngày (ksrq)", "type": "date"}, {"name": "jsrq", "label": "Đến ngày (jsrq)", "type": "date"}, {"name": "jzzt", "label": "Trạng thái quyết toán (jzzt)", "type": "text"}]}
        submitLabel="Quyết toán"
        kind="BLOCKED-NO-API"
        endpoint="DB Sett nội bộ — OutpatientAccounting (quyết toán ngoại trú) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
