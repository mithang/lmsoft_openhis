import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { RETURNED_COLUMNS, RETURNED_DETAIL_COLUMNS } from '@/lib/mua-hang';

export const dynamic = 'force-dynamic';

/** kho/tra-ve — Trả về kho (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
 title: 'Trả về kho', description: 'Trả vật tư về kho — đúng bản gốc.',
 action: 'ReturnedGrid', columns: RETURNED_COLUMNS, detailColumns: RETURNED_DETAIL_COLUMNS,
 searchFields: [{ name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }], detailAction: 'ReturnedDetailById', detailParam: 'thId', idField: 'thId', toolbarActions: [{ label: 'Sinh số phiếu trả nội bộ', action: 'NewNbthdh' }],
}} />
    </Shell>
  );
}
