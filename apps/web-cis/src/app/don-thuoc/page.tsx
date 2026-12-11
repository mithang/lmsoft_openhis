import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /don-thuoc — Đơn thuốc.
 * Gốc .NET: PrescriptionController (18 action)
 */
export default async function DonThuocPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đơn thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">Đơn thuốc ngoại trú (cfh): tra cứu, xem chi tiết, in đơn. Kê đơn kiểm tra dị ứng/liều theo chuẩn an toàn lâm sàng — alert cố định, không toast.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — Prescription (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "cfh", "label": "Số đơn thuốc (cfh)", "type": "text"}, {"name": "mzh", "label": "Số khám bệnh (mzh)", "type": "text"}, {"name": "xm", "label": "Họ tên bệnh nhân (xm)", "type": "text"}]}
        submitLabel="Tra cứu đơn thuốc"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — Prescription (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
