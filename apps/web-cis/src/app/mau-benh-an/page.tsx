import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /mau-benh-an — Mẫu bệnh án / Mẫu chẩn đoán.
 * Gốc .NET: MRecordTemplateController (4 action) + DiagnosticTemplateController (kế thừa Index/Form)
 */
export default async function MauBenhAnPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Mẫu bệnh án / Mẫu chẩn đoán</h1>
      <p className="mt-1 text-sm text-slate-600">Mẫu bệnh án (MRecordTemplate) và mẫu chẩn đoán (DiagnosticTemplate — chỉ kế thừa Index/Form): tra cứu, áp dụng mẫu.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — MRecordTemplate / DiagnosticTemplate (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "bllxmc", "label": "Loại bệnh án (bllxmc)", "type": "text"}]}
        submitLabel="Tra cứu mẫu"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — MRecordTemplate / DiagnosticTemplate (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
