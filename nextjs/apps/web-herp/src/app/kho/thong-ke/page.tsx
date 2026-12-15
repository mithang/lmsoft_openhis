import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** kho/thong-ke — Thống kê nhập–xuất–tồn (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Thống kê nhập–xuất–tồn', description: 'Thống kê PSI theo kho/kỳ — đúng PSIStatisticsController gốc.',
        action: 'PsiStatistics',
        searchFields: [{ name: 'warehouseId', label: 'ID kho' }, { name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }, { name: 'keyWord', label: 'Từ khóa vật tư' }],
      }} />
    </Shell>
  );
}
