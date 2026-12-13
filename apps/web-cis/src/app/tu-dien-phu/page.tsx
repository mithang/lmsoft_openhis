import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tu-dien-phu — Từ điển phụ / Bộ phận cơ thể.
 * Gốc .NET: AuxiliaryDictionaryController (5 action) + UsageLinkageController (4) + BodyPartsController (11) + DoctorRemarkController (4)
 */
export default async function TuDienPhuPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Từ điển phụ / Bộ phận cơ thể</h1>
      <p className="mt-1 text-sm text-slate-600">Từ điển phụ (AuxiliaryDictionary), liên kết cách dùng (UsageLinkage), bộ phận cơ thể (BodyParts), ghi chú bác sĩ (DoctorRemark).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — AuxiliaryDictionary / UsageLinkage / BodyParts / DoctorRemark (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "mc", "label": "Tên (mc)", "type": "text"}]}
        submitLabel="Tra cứu từ điển"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — AuxiliaryDictionary / UsageLinkage / BodyParts / DoctorRemark (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
