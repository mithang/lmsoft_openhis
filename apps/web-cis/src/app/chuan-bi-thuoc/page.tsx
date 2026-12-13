import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /chuan-bi-thuoc — Chuẩn bị thuốc.
 * Gốc .NET: PrepareMedicineController (23 action)
 */
export default async function ChuanBiThuocPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chuẩn bị thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">Chuẩn bị thuốc nội trú (sldh): lập đơn lĩnh, đối chiếu tồn kho khoa, xác nhận chuẩn bị.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — PrepareMedicine (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "sldh", "label": "Số đơn lĩnh (sldh)", "type": "text"}, {"name": "zyh", "label": "Số nội trú (zyh)", "type": "text"}]}
        submitLabel="Tìm đơn chuẩn bị thuốc"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — PrepareMedicine (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
