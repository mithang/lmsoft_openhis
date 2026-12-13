import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /duyet-y-lenh — Duyệt y lệnh / Thử phản ứng.
 * Gốc .NET: OrderAuditController (35 action: submitOrderList, InputresultsSkintest, PrepareMedicineApply…)
 */
export default async function DuyetYLenhPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Duyệt y lệnh / Thử phản ứng</h1>
      <p className="mt-1 text-sm text-slate-600">Duyệt y lệnh (submitOrderList), nhập kết quả thử phản ứng da (InputresultsSkintest), chuẩn bị thuốc (PrepareMedicineApply).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — OrderAudit (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "zyh", "label": "Số nội trú (zyh)", "type": "text"}]}
        submitLabel="Tra cứu y lệnh chờ duyệt"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — OrderAudit (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
