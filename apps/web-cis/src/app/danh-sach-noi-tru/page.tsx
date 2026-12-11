import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-sach-noi-tru — Danh sách nội trú.
 * Gốc .NET: InpatientListController (15 action: Inpatient, MedicalorderQuery, InHosFee, InHosMedReturn…)
 */
export default async function DanhSachNoiTruPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh sách nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">Danh sách bệnh nhân nội trú theo khu/buồng: y lệnh, phí, hoàn phí, trả thuốc, in ấn.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — InpatientList (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "zyh", "label": "Số nội trú (zyh)", "type": "text"}, {"name": "xm", "label": "Họ tên bệnh nhân (xm)", "type": "text"}, {"name": "bq", "label": "Khoa / Buồng (bq)", "type": "text"}]}
        submitLabel="Tra cứu"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — InpatientList (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
