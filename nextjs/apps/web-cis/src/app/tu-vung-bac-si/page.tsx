import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tu-vung-bac-si — Từ vựng bác sĩ.
 * Gốc .NET: WordsController — chỉ kế thừa Index/Form từ OrgControllerBase
 */
export default async function TuVungBacSiPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Từ vựng bác sĩ</h1>
      <p className="mt-1 text-sm text-slate-600">Từ vựng / cụm từ dùng sẵn của bác sĩ khi ghi bệnh án.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — Words (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "mc", "label": "Từ vựng (mc)", "type": "text"}]}
        submitLabel="Tra cứu từ vựng"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — Words (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
