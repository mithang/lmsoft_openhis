import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** mua-hang/thanh-toan — Thanh toán (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Thanh toán', description: 'Thanh toán hóa đơn mua (YY157/YY133) — đúng PurchaseController.GetBillPayGridJson gốc.',
        action: 'BillPayGrid', paged: false,
        searchFields: [{ name: 'qybm', label: 'Mã doanh nghiệp' }],
      }} />
    </Shell>
  );
}
