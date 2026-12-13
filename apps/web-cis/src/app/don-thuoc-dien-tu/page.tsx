import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /don-thuoc-dien-tu — Đơn thuốc điện tử.
 * Gốc .NET: ElectronicPrescriptionController (5 action: examForm, medicineForm, cfForm, backForm, GetGridJson)
 */
export default async function DonThuocDienTuPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đơn thuốc điện tử</h1>
      <p className="mt-1 text-sm text-slate-600">Đơn thuốc điện tử (cfForm, medicineForm, backForm): kê đơn, duyệt, thu hồi. Dữ liệu đơn thuốc thật chỉ về khi mở khóa.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — ElectronicPrescription (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "cfh", "label": "Số đơn điện tử (cfh)", "type": "text"}]}
        submitLabel="Tra cứu đơn điện tử"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — ElectronicPrescription (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
