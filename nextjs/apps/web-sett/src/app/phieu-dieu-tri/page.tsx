import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /phieu-dieu-tri — Phiếu điều trị.
 * Gốc .NET: TherapistAdviceController.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phiếu điều trị</h1>
      <p className="mt-1 text-sm text-slate-600">Phiếu điều trị / y lệnh điều trị (TherapistAdvice).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB Sett nội bộ — TherapistAdvice (phiếu điều trị) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
      />
      <BlockedActionForm
        fields={[{"name": "zyh", "label": "Số nội trú (zyh)", "type": "text"}, {"name": "xm", "label": "Họ tên (xm)", "type": "text"}, {"name": "ssmc", "label": "Tên thủ thuật (ssmc)", "type": "text"}, {"name": "srl", "label": "Số lượng (srl)", "type": "text"}]}
        submitLabel="Tra cứu"
        kind="BLOCKED-NO-API"
        endpoint="DB Sett nội bộ — TherapistAdvice (phiếu điều trị) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
