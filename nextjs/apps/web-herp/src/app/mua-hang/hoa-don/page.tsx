import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** mua-hang/hoa-don — Hóa đơn mua hàng (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Hóa đơn mua hàng', description: 'Hóa đơn mua hàng (YY132) — đúng PurchaseController.GetBillGridJson gốc.',
        action: 'BillGrid', paged: false,
        searchFields: [{ name: 'qybm', label: 'Mã doanh nghiệp' }, { name: 'fpmxbhcxtj', label: 'Điều kiện tra cứu hóa đơn' }],
      }} />
    </Shell>
  );
}
