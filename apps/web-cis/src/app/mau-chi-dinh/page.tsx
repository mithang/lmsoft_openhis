import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /mau-chi-dinh — Mẫu chỉ định / Gói dịch vụ.
 * Gốc .NET: DoctorServiceTemplateController (10 action) + InspectionTemplateController (10 action) + GroupPackageController (5 action)
 */
export default async function MauChiDinhPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Mẫu chỉ định / Gói dịch vụ</h1>
      <p className="mt-1 text-sm text-slate-600">Mẫu dịch vụ bác sĩ (DoctorServiceTemplate), mẫu xét nghiệm/CĐHA (InspectionTemplate) và gói khám (GroupPackage).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — DoctorServiceTemplate / InspectionTemplate / GroupPackage (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "fwmc", "label": "Tên dịch vụ (fwmc)", "type": "text"}]}
        submitLabel="Tra cứu mẫu"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — DoctorServiceTemplate / InspectionTemplate / GroupPackage (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
