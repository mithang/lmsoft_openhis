import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /sinh-hieu — Sinh hiệu nội trú.
 * Gốc .NET: InpatientVitalSignsController (17 action)
 */
export default async function SinhHieuPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Sinh hiệu nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">Sinh hiệu nội trú (mạch, huyết áp, nhiệt độ, SpO2): nhập, theo dõi, cảnh báo ngoài khoảng tham chiếu — giá trị nguy kịch là alert cố định.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — InpatientVitalSigns (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "zyh", "label": "Số nội trú (zyh)", "type": "text"}]}
        submitLabel="Tra cứu sinh hiệu"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — InpatientVitalSigns (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
