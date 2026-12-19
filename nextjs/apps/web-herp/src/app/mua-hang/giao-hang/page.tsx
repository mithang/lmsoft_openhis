import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { DELIVERY_COLUMNS } from '@/lib/mua-hang';

export const dynamic = 'force-dynamic';

/** mua-hang/giao-hang — Giao hàng (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Giao hàng', description: 'Hàng mua + truy vấn giao nhập/xuất — đúng bản gốc.',
        action: 'DeliveryGrid', paged: false, manualLoad: true, columns: DELIVERY_COLUMNS,
        searchFields: [{ name: 'qybm', label: 'Nhà cung cấp', placeholder: 'Vui lòng chọn nhà cung cấp', required: true, supplierSelector: true }, { name: 'psmxbhcxtj', label: 'Điều kiện tra cứu giao hàng' }],
      }} />
    </Shell>
  );
}
