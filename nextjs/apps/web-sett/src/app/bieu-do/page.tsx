import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /bieu-do — Biểu đồ mẫu (Highcharts) — HARD-BAN cho Sample1–16.
 * Gốc .NET: HighchartsController.Sample1–Sample16 trả view Samples với dữ liệu
 * biểu đồ mẫu cứng của vendor (vd Sample3: 35000, 33000, 31000...). Không phải
 * số liệu viện phí thật — không migrate. Biểu đồ lượt khám thật (Home/Default)
 * xem ở dashboard — đang BLOCKED-NO-API.
 */
export default async function BieuDoPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Biểu đồ mẫu (vendor)</h1>
      <p className="mt-1 text-sm text-slate-600">Biểu đồ mẫu Highcharts Sample1–16 — dữ liệu mẫu cứng của vendor trong Sett Web.</p>
      <BlockedPanel
        kind="HARD-BAN"
        title="Không hỗ trợ trong phiên bản này"
        endpoint="Sett Web Areas/HighchartsManage/Views/Samples — dữ liệu biểu đồ mẫu cứng của vendor"
        unlock="Không mở: dữ liệu mẫu cứng, không phải số liệu viện phí thật. Biểu đồ lượt khám thật xem ở dashboard (BLOCKED-NO-API)."
      />
    </Shell>
  );
}
