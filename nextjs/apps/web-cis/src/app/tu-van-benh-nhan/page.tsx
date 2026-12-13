import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tu-van-benh-nhan — Tư vấn bệnh nhân ngoại trú.
 * Gốc .NET: OutpatientConsultController (15 action)
 */
export default async function TuVanBenhNhanPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tư vấn bệnh nhân ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">Tư vấn bệnh nhân ngoại trú: tiếp nhận tư vấn, theo dõi.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — OutpatientConsult (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "mzh", "label": "Số khám bệnh (mzh)", "type": "text"}, {"name": "xm", "label": "Họ tên bệnh nhân (xm)", "type": "text"}]}
        submitLabel="Tra cứu tư vấn"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — OutpatientConsult (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
