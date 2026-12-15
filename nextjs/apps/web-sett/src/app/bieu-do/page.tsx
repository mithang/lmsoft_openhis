import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-156 Sett phần 3 — dữ liệu/ghi thật qua Sett.API /api/Parity (allowlist 98). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Biểu đồ lượt khám thật</h1>
      <p className="mt-1 text-sm text-slate-600">Highcharts gốc: lượt khám ngoại trú/nội trú theo tháng thật từ mz_gh/zy_brjbxx. Sample1–16 dữ liệu mẫu cứng vendor — không migrate (hard-ban giữ nguyên).</p>
      <SettParityPanel sections={[
        { title: 'Lượt khám ngoại trú theo tháng', action: 'Highcharts_GetVisitNum', autoLoad: true,
          fields: [],
          columns: [{ key: 'thang', label: 'Tháng' }, { key: 'luot', label: 'Lượt khám' }] },
        { title: 'Lượt nhập viện theo tháng', action: 'Highcharts_GetInpatientVisitNum', autoLoad: true,
          fields: [],
          columns: [{ key: 'thang', label: 'Tháng' }, { key: 'luot', label: 'Lượt nhập viện' }] },
      ]} />
    </Shell>
  );
}
