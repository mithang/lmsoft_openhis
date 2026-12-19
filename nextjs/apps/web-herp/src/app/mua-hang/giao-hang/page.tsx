import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { DELIVERY_COLUMNS } from '@/lib/mua-hang';

export const dynamic = 'force-dynamic';

/** mua-hang/giao-hang — Giao hàng (dot-146; dot-1524 cursor psmxbhcxtj='' cố định như postData gốc Delivery.cshtml, không nhập tay). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Giao hàng', description: 'Hàng mua + truy vấn giao nhập/xuất — đúng bản gốc.',
        action: 'DeliveryGrid', paged: false, manualLoad: true, columns: DELIVERY_COLUMNS, fixedParams: { psmxbhcxtj: '' },
        searchFields: [{ name: 'qybm', label: 'Nhà cung cấp', placeholder: 'Vui lòng chọn nhà cung cấp', required: true, supplierSelector: true }],
      }} />
    </Shell>
  );
}
