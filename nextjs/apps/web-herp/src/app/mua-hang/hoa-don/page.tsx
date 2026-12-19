import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { BILL_COLUMNS } from '@/lib/mua-hang';

export const dynamic = 'force-dynamic';

/** mua-hang/hoa-don — Hóa đơn mua hàng (dot-146; dot-1524 cursor fpmxbhcxtj='1' cố định như postData gốc Bill.cshtml, không nhập tay). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Hóa đơn mua hàng', description: 'Hóa đơn mua hàng — đúng bản gốc.',
        action: 'BillGrid', paged: false, manualLoad: true, columns: BILL_COLUMNS, fixedParams: { fpmxbhcxtj: '1' },
        searchFields: [{ name: 'qybm', label: 'Nhà cung cấp', placeholder: 'Vui lòng chọn nhà cung cấp', required: true, supplierSelector: true }],
      }} />
    </Shell>
  );
}
