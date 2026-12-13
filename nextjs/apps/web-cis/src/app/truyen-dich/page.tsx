import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /truyen-dich — Truyền dịch / Tiêm.
 * Gốc .NET: InfusionController (18 action: Injection, StartInfusion, EndInfusion, SyncSettRpDetail…)
 */
export default async function TruyenDichPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Truyền dịch / Tiêm</h1>
      <p className="mt-1 text-sm text-slate-600">Truyền dịch ngoại trú (PatientListQuery, StartInfusion, EndInfusion, PrintBottleLabel): bắt đầu/kết thúc truyền, in nhãn chai. Đồng bộ chi tiết toa qua Sett.API (SyncSettRpDetail) nên phần đó chặn JWT.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — Infusion (chỉ CIS Web 5234 đọc được); SyncSettRpDetail qua Sett.API (cần token Sett.API)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "mzh", "label": "Số khám bệnh (mzh)", "type": "text"}, {"name": "xm", "label": "Họ tên bệnh nhân (xm)", "type": "text"}]}
        submitLabel="Tra cứu truyền dịch"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — Infusion (chỉ CIS Web 5234 đọc được); SyncSettRpDetail qua Sett.API (cần token Sett.API)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
