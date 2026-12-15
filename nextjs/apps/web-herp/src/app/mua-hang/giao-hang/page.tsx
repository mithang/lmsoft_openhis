import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** mua-hang/giao-hang — Giao hàng (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Giao hàng', description: 'Giao hàng mua + truy vấn giao nhập/xuất — đúng PurchaseController.GetDeliveryGridJson / DeliveryQueryController gốc.',
        action: 'DeliveryGrid', paged: false,
        searchFields: [{ name: 'qybm', label: 'Mã doanh nghiệp' }, { name: 'psmxbhcxtj', label: 'Điều kiện tra cứu giao hàng' }],
      }} />
    </Shell>
  );
}
