import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tra-thuoc-noi-tru — Trả thuốc nội trú.
 * Gốc .NET: InpatientMedReturnController (6 action)
 */
export default async function TraThuocNoiTruPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Trả thuốc nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">Trả thuốc nội trú về kho: lập phiếu trả, xác nhận.</p>
      <BlockedActionForm
        fields={[{"name": "zyh", "label": "Số nội trú (zyh)", "type": "text"}]}
        submitLabel="Tra cứu trả thuốc"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — InpatientMedReturn (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
          <CisWorkspace slug="tra-thuoc-noi-tru" />
    </Shell>
  );
}
