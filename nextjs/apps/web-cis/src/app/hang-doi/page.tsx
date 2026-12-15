import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { BlockedActionForm } from '@/components/BlockedActionForm';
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
      <p className="mt-1 text-sm text-slate-600">Danh sách hàng đợi phòng khám là dữ liệu thật ở workspace bên dưới (dot-148). Chỉ nút gọi số (CallNumber → Sett.API SignInState) còn chặn token Sett.API riêng (F-API-01).</p>
      <BlockedActionForm
        fields={[{"name": "ks", "label": "Mã phòng khám (ks)", "type": "text"}, {"name": "xh", "label": "Số thứ tự gọi (xh)", "type": "text"}]}
        submitLabel="Gọi số"
        kind="BLOCKED-JWT"
        endpoint="Sett.API api/Queue/SignInState (qua SiteSettAPIHelper — cần token Sett.API)"
        unlock="Cần token Sett.API: GetTokenFromApi (quyết F-API-01 localhost-trust đang chờ user) + Sett.API 7002 đang chạy."
        hint="Chỉ gọi số còn chặn: form nhập đúng tên field gốc .NET, submit chỉ hiển thị trạng thái chặn thật, không gọi số giả. Danh sách hàng đợi bên dưới là dữ liệu thật."
      />
      <CisWorkspace slug="hang-doi" />
    </Shell>
  );
}
