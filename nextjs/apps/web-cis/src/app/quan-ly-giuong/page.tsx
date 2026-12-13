import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /quan-ly-giuong — Quản lý giường / Mức phí giường.
 * Gốc .NET: WardMaintenanceController (31 action) + BedLevelChargeController (4 action)
 */
export default async function QuanLyGiuongPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản lý giường / Mức phí giường</h1>
      <p className="mt-1 text-sm text-slate-600">Quản lý giường bệnh (WardMaintenance, 31 action) và mức phí giường (BedLevelCharge). Ghi chú: cột BedNo còn thiếu là quyết chờ user (deferred) — không tự sửa.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — WardMaintenance / BedLevelCharge (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "bq", "label": "Buồng (bq)", "type": "text"}]}
        submitLabel="Tra cứu giường"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — WardMaintenance / BedLevelCharge (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
