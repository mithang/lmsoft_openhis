import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /hoan-tien-noi-tru — Hoàn tiền nội trú.
 * Gốc .NET: InpatientRefundController.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hoàn tiền nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">Hoàn tiền nội trú đã thu (InpatientRefund / HospitalRefund).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB Sett nội bộ — InpatientRefund (hoàn tiền nội trú) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
      />
      <BlockedActionForm
        fields={[{"name": "zyh", "label": "Số nội trú (zyh)", "type": "text"}, {"name": "tkh", "label": "Tiền hoàn (tkh)", "type": "text"}, {"name": "thly", "label": "Lý do hoàn (thly)", "type": "text"}]}
        submitLabel="Hoàn tiền"
        kind="BLOCKED-NO-API"
        endpoint="DB Sett nội bộ — InpatientRefund (hoàn tiền nội trú) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
