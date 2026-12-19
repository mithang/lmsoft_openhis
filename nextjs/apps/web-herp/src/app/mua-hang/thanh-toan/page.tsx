import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { BILL_PAY_COLUMNS } from '@/lib/mua-hang';

export const dynamic = 'force-dynamic';

/** mua-hang/thanh-toan — Thanh toán (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Thanh toán', description: 'Toán hóa đơn mua — đúng bản gốc.',
        action: 'BillPayGrid', paged: false, manualLoad: true, columns: BILL_PAY_COLUMNS,
        searchFields: [{ name: 'qybm', label: 'Nhà cung cấp', placeholder: 'Vui lòng chọn nhà cung cấp', required: true, supplierSelector: true }],
      }} />
    </Shell>
  );
}
