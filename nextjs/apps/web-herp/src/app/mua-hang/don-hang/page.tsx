import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { ORDER_COLUMNS, ORDER_DETAIL_COLUMNS } from '@/lib/mua-hang';

export const dynamic = 'force-dynamic';

/** mua-hang/don-hang — Đơn mua hàng (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Đơn mua hàng', description: 'Đơn mua từ kế hoạch đã duyệt, duyệt đơn — đúng bản gốc.',
        action: 'OrderInfo',
        searchFields: [{ name: 'orderNo', label: 'Số đơn' }, { name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }],
        columns: ORDER_COLUMNS, detailAction: 'OrderDetailGroup', detailParam: 'orderNo', detailColumns: ORDER_DETAIL_COLUMNS,
      }} />
    </Shell>
  );
}
