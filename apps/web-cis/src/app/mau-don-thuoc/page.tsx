import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /mau-don-thuoc — Mẫu đơn thuốc.
 * Gốc .NET: PresTemplateController (11 action)
 */
export default async function MauDonThuocPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Mẫu đơn thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">Mẫu đơn thuốc (PresTemplate): tra cứu, áp dụng mẫu khi kê đơn.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — PresTemplate (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "cfmc", "label": "Tên mẫu đơn (cfmc)", "type": "text"}]}
        submitLabel="Tra cứu mẫu đơn"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — PresTemplate (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
