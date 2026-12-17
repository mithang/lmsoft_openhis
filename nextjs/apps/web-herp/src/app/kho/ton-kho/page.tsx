import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** kho/ton-kho — Tồn kho (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
 title: 'Tồn kho', description: 'Tồn kho theo kho/lô/hạn dùng — đúng StorageController.GetWarehouseStorage gốc.',
 action: 'WarehouseStorage',
 searchFields: [{ name: 'keyWord', label: 'Từ khóa vật tư' }, { name: 'warehouseId', label: 'ID kho' }, { name: 'ygq', label: 'Đã hết hạn', type: 'checkbox', defaultValue: '0' }, { name: 'mxyx', label: 'Chỉ tồn hiệu lực', type: 'checkbox', defaultValue: '1', uncheckedValue: '' }],
 detailAction: 'WarehouseStorageDetail', detailParam: 'proId',
}} />
    </Shell>
  );
}
