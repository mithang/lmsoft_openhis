import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** kho/het-han — Vật tư hết hạn (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
 title: 'Vật tư hết hạn', description: 'Vật tư sắp/đã hết hạn theo lô — đúng StorageController.GetExpiredStorageDetail gốc.',
 action: 'ExpiredStorage',
 searchFields: [{ name: 'keyWord', label: 'Từ khóa vật tư' }, { name: 'warehouseId', label: 'ID kho' }, { name: 'mxyx', label: 'Chỉ tồn hiệu lực', type: 'checkbox', defaultValue: '1', uncheckedValue: '' }],
 
}} />
    </Shell>
  );
}
