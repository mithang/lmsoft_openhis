import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** kho/xuat-truc-tiep — Xuất trực tiếp (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
 title: 'Xuất trực tiếp', description: 'Xuất trực tiếp cho khoa — đúng StorageController.SaveDirectDelivery gốc.',
 action: 'ReceiptMain',
 searchFields: [{ name: 'keyWord', label: 'Từ khóa vật tư' }, { name: 'warehouseId', label: 'ID kho' }],
 fixedParams: { from: 'query' }, detailAction: 'ReceiptDetail', detailParam: 'crkId', toolbarActions: [{ label: 'Sinh số phiếu xuất trực tiếp', action: 'NewZjckdh' }],
}} />
    </Shell>
  );
}
