import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-155 Sett phần 2 — dữ liệu/ghi thật qua Sett.API /api/Parity. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Báo cáo viện phí</h1>
      <p className="mt-1 text-sm text-slate-600">Thống kê doanh thu thật từ mz_js (quyết toán hiệu lực). Mẫu in Report Server gốc chưa có — số liệu gốc, không phải mẫu in.</p>
      <SettParityPanel sections={[
        { title: 'Doanh thu theo ngày', action: 'Report_GetRevenueByDay', autoLoad: true,
          fields: [{ name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }],
          columns: [{ key: 'ngay', label: 'Ngày' }, { key: 'jsCount', label: 'Số quyết toán' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'xjzf', label: 'Tiền mặt' }] },
        { title: 'Doanh thu theo khoa', action: 'Report_GetRevenueByDept',
          fields: [{ name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }],
          columns: [{ key: 'ks', label: 'Khoa' }, { key: 'jsCount', label: 'Số quyết toán' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'xjzf', label: 'Tiền mặt' }] },
      ]} />
    </Shell>
  );
}
