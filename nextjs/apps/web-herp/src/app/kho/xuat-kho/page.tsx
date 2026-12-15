import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { ChungTuForm } from '@/components/ChungTuForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** kho/xuat-kho — Xuất kho (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
 title: 'Xuất kho', description: 'Chứng từ xuất kho — đúng StorageController.SaveOutStorageInfo gốc.',
 action: 'ReceiptMain',
 fixedParams: { from: 'query' }, searchFields: [{ name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }], detailAction: 'ReceiptDetail', detailParam: 'crkId', toolbarActions: [{ label: 'Sinh số phiếu xuất', action: 'NewCkdh' }],
}} />
      <ChungTuForm initialMode="out" lockMode />
    </Shell>
  );
}
