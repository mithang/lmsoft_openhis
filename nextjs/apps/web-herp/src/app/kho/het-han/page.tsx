import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { EXPIRED_STORAGE_COLUMNS } from '@/lib/kho-grid';

export const dynamic = 'force-dynamic';

/** kho/het-han — Vật tư hết hạn (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
 title: 'Vật tư hết hạn', description: 'Vật tư sắp/đã hết hạn theo lô — đúng bản gốc.',
 action: 'ExpiredStorage', columns: EXPIRED_STORAGE_COLUMNS,
 searchFields: [{ name: 'keyWord', label: 'Từ khóa vật tư' }, { name: 'warehouseId', label: 'Kho', type: 'select', optionsAction: 'CurrentUserKfList', optionsValueKey: 'kfId', optionsTextKey: 'kfName', optionsEmptyLabel: 'Kho hiện tại (mặc định)', optionsAutoSelectFirst: true }, { name: 'mxyx', label: 'Chỉ tồn hiệu lực', type: 'checkbox', defaultValue: 'true', checkedValue: 'true', uncheckedValue: 'false' }],
 
}} />
    </Shell>
  );
}
