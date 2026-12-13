import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /hoan-tien-ngoai-tru — Hoàn tiền ngoại trú.
 * Gốc .NET: OutpatientRefundController.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hoàn tiền ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">Hoàn tiền khám ngoại trú đã thu (OutpatientRefund).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB Sett nội bộ — OutpatientRefund (hoàn tiền ngoại trú) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
      />
      <BlockedActionForm
        fields={[{"name": "mzh", "label": "Số khám bệnh (mzh)", "type": "text"}, {"name": "tkh", "label": "Tiền hoàn (tkh)", "type": "text"}, {"name": "thly", "label": "Lý do hoàn (thly)", "type": "text"}]}
        submitLabel="Hoàn tiền"
        kind="BLOCKED-NO-API"
        endpoint="DB Sett nội bộ — OutpatientRefund (hoàn tiền ngoại trú) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
