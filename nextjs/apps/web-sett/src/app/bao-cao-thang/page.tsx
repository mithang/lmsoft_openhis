import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-155 Sett phần 2 — dữ liệu/ghi thật qua Sett.API /api/Parity. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Báo cáo tháng</h1>
      <p className="mt-1 text-sm text-slate-600">Doanh thu theo tháng thật từ mz_js.</p>
      <SettParityPanel sections={[
        { title: 'Doanh thu theo tháng', action: 'Report_GetRevenueByMonth', autoLoad: true,
          fields: [{ name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }],
          columns: [{ key: 'thang', label: 'Tháng' }, { key: 'jsCount', label: 'Số quyết toán' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'xjzf', label: 'Tiền mặt' }] },
      ]} />
    </Shell>
  );
}
