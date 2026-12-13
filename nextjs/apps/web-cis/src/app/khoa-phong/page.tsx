import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /khoa-phong — Khoa / Phòng.
 * Gốc .NET: SysDepartmentController (1 action: GetSelectJson)
 */
export default async function KhoaPhongPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Khoa / Phòng</h1>
      <p className="mt-1 text-sm text-slate-600">Danh sách khoa/phòng theo tổ chức (GetSelectJson). Tên khoa thật qua BaseAPI GetsysDepartList cần JWT — trang này hiển thị trạng thái chặn NO-API của nguồn repo CIS.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB Base nội bộ — SysDepartment.GetSelectJson (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "organizeId", "label": "Mã tổ chức (organizeId)", "type": "text"}]}
        submitLabel="Tra cứu khoa"
        kind="BLOCKED-NO-API"
        endpoint="DB Base nội bộ — SysDepartment.GetSelectJson (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
