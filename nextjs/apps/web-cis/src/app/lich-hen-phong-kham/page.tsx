import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /lich-hen-phong-kham — Lịch hẹn phòng khám / Hội chẩn.
 * Gốc .NET: ClinicApplyController (6 action) + ClinicMettingController (override Index)
 */
export default async function LichHenPhongKhamPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Lịch hẹn phòng khám / Hội chẩn</h1>
      <p className="mt-1 text-sm text-slate-600">Lịch hẹn hội chẩn (ClinicApply: GetClinicApplyGridJson, Accept, Back, EnterMetting, yczlEndOpetration) và phòng họp hội chẩn (ClinicMetting — override Index).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — ClinicApply / ClinicMetting (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "sqzt", "label": "Trạng thái duyệt (sqzt)", "type": "text"}]}
        submitLabel="Tra cứu lịch hẹn"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — ClinicApply / ClinicMetting (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
