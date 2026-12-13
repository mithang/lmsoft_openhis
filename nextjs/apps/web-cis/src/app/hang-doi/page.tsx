import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /hang-doi — Hàng đợi / Gọi số khám.
 * Gốc .NET: QueueInfoController (2 action: Index, CallNumber — CallNumber qua Sett.API SignInState)
 */
export default async function HangDoiPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hàng đợi / Gọi số khám</h1>
      <p className="mt-1 text-sm text-slate-600">Hàng đợi phòng khám và gọi số (CallNumber): gọi bệnh nhân vào khám theo thứ tự. Nút gọi số gọi Sett.API SignInState nên bị chặn JWT riêng.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB CIS nội bộ — QueueInfo (chỉ CIS Web 5234 đọc được); CallNumber qua Sett.API SignInState (cần token Sett.API)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
      />
      <BlockedActionForm
        fields={[{"name": "ks", "label": "Mã phòng khám (ks)", "type": "text"}, {"name": "xh", "label": "Số thứ tự gọi (xh)", "type": "text"}]}
        submitLabel="Gọi số"
        kind="BLOCKED-JWT"
        endpoint="Sett.API api/Queue/SignInState (qua SiteSettAPIHelper — cần token Sett.API)"
        unlock="Cần token Sett.API: GetTokenFromApi (quyết F-API-01 localhost-trust đang chờ user) + Sett.API 7002 đang chạy."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
