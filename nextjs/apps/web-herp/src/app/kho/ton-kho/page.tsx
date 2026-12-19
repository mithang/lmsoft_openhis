import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { WAREHOUSE_STORAGE_COLUMNS, WAREHOUSE_STORAGE_DETAIL_COLUMNS } from '@/lib/kho-grid';

export const dynamic = 'force-dynamic';

/** kho/ton-kho — Tồn kho (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
 title: 'Tồn kho', description: 'Tồn kho theo kho/lô/hạn dùng — đúng bản gốc.',
 action: 'WarehouseStorage', columns: WAREHOUSE_STORAGE_COLUMNS, detailColumns: WAREHOUSE_STORAGE_DETAIL_COLUMNS,
 searchFields: [{ name: 'keyWord', label: 'Từ khóa vật tư' }, { name: 'warehouseId', label: 'Kho', type: 'select', optionsAction: 'CurrentUserKfList', optionsValueKey: 'kfId', optionsTextKey: 'kfName', optionsEmptyLabel: 'Kho hiện tại (mặc định)', optionsAutoSelectFirst: true }, { name: 'ygq', label: 'Đã hết hạn', type: 'checkbox', defaultValue: 'false', checkedValue: 'true', uncheckedValue: 'false' }, { name: 'mxyx', label: 'Chỉ tồn hiệu lực', type: 'checkbox', defaultValue: 'true', checkedValue: 'true', uncheckedValue: 'false' }],
 detailAction: 'WarehouseStorageDetail', detailParam: 'proId', idField: 'productId', detailParamsFromSearch: { zt: { field: 'mxyx', whenValue: 'true', value: '1' } },
}} />
    </Shell>
  );
}
