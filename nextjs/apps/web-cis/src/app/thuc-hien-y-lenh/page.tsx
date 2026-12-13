import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /thuc-hien-y-lenh — Thực hiện y lệnh.
 * Gốc .NET: OrderExecutionController (19 action; 2 phương thức [NonAction] không tính route)
 */
export default async function ThucHienYLenhPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thực hiện y lệnh</h1>
      <p className="mt-1 text-sm text-slate-600">Thực hiện y lệnh nội trú: xác nhận đã thực hiện, ghi thời gian thực hiện (Vzxsj). Hai helper doOrderExecution / Validatepatryrq là [NonAction], không phải route.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — OrderExecution (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "zyh", "label": "Số nội trú (zyh)", "type": "text"}]}
        submitLabel="Tra cứu y lệnh chờ thực hiện"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — OrderExecution (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
