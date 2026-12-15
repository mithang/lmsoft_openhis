import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** mua-hang/don-hang — Đơn mua hàng (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Đơn mua hàng', description: 'Đơn mua từ kế hoạch đã duyệt, duyệt đơn — đúng PurchasingOrderController gốc.',
        action: 'OrderInfo',
        searchFields: [{ name: 'orderNo', label: 'Số đơn' }, { name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }],
        detailAction: 'OrderDetailGroup', detailParam: 'orderNo',
      }} />
    </Shell>
  );
}
