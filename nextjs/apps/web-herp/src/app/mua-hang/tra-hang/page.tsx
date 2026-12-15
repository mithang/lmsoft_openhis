import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** mua-hang/tra-hang — Trả hàng (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Trả hàng', description: 'Phiếu trả hàng nhà cung cấp — đúng ReturnedMaterialsController gốc.',
        action: 'ReturnedGrid',
        searchFields: [{ name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }],
        detailAction: 'ReturnedDetailById', detailParam: 'thId', idField: 'thId',
        rowActions: [{ label: 'Xóa phiếu trả', action: 'ReturnedDelete', params: { thId: 'thId' }, confirm: 'Xóa phiếu trả này?' }],
      }} />
    </Shell>
  );
}
