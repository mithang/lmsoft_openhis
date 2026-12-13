import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /di-ung — Dị ứng thuốc.
 * Gốc .NET: AllergyController (13 action: OutHosAllergyManage, InHosAllergyManage, SaveAllergyInfo…)
 */
export default async function DiUngPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Dị ứng thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">Quản lý dị ứng (SaveAllergyInfo): dị ứng ngoại trú (GetMzPatientListJson) và nội trú (GetZyPatientListJson), thuốc kháng sinh liên quan (GetKssYpListJson). Dị ứng luôn hiển thị ở sticky header encounter khi mở khóa.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — Allergy (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "mzh", "label": "Số khám bệnh (mzh)", "type": "text"}, {"name": "xm", "label": "Họ tên bệnh nhân (xm)", "type": "text"}]}
        submitLabel="Tra cứu dị ứng"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — Allergy (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
