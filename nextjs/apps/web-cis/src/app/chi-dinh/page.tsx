import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /chi-dinh — Chỉ định / Y lệnh.
 * Gốc .NET: DoctorsAdviceController (31 action: AdviceList, AdviceStop, TransferWardStop, HistoricalOrders…)
 */
export default async function ChiDinhPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chỉ định / Y lệnh</h1>
      <p className="mt-1 text-sm text-slate-600">Y lệnh bác sĩ (AdviceList, GetPatientQuery): kê y lệnh, dừng y lệnh (AdviceStop), chuyển khoa dừng (TransferWardStop), lưu thành mẫu (saveAsTemplate).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — DoctorsAdvice (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "zyh", "label": "Số nội trú (zyh)", "type": "text"}, {"name": "xm", "label": "Họ tên bệnh nhân (xm)", "type": "text"}]}
        submitLabel="Tra cứu y lệnh"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — DoctorsAdvice (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
