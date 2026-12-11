import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc — Danh mục hệ thống CIS.
 * Gốc .NET: BaseDataController (10 action) + VisitDeptSetController (5) + BespeakRegisterManageController (14) + InspectionCategoryController (5)
 */
export default async function DanhMucPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục hệ thống CIS</h1>
      <p className="mt-1 text-sm text-slate-600">Danh mục nền CIS (BaseData), cài đặt khoa khám (VisitDeptSet), quản lý đặt lịch (BespeakRegisterManage), loại xét nghiệm (InspectionCategory).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — BaseData / VisitDeptSet / BespeakRegisterManage / InspectionCategory (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "mc", "label": "Tên danh mục (mc)", "type": "text"}]}
        submitLabel="Tra cứu danh mục"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — BaseData / VisitDeptSet / BespeakRegisterManage / InspectionCategory (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
