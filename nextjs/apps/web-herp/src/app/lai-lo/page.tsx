import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** lai-lo — Lãi / lỗ kho (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Lãi / lỗ kho', description: 'Nguyên nhân lãi/lỗ (syyy), truy vấn và nộp lãi/lỗ — đúng ProfitAndLossController gốc.',
        action: 'LossProfitList',
        searchFields: [{ name: 'warehouseId', label: 'ID kho' }, { name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }],
        toolbarActions: [{ label: 'Sinh số phiếu lãi/lỗ', action: 'GenerateLossDjh' }],
      }} />
    </Shell>
  );
}
