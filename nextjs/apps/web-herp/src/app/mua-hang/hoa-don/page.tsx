import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { BILL_COLUMNS } from '@/lib/mua-hang';

export const dynamic = 'force-dynamic';

/** mua-hang/hoa-don — Hóa đơn mua hàng (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Hóa đơn mua hàng', description: 'Hóa đơn mua hàng — đúng bản gốc.',
        action: 'BillGrid', paged: false, columns: BILL_COLUMNS,
        searchFields: [{ name: 'qybm', label: 'Mã doanh nghiệp' }, { name: 'fpmxbhcxtj', label: 'Điều kiện tra cứu hóa đơn' }],
      }} />
    </Shell>
  );
}
