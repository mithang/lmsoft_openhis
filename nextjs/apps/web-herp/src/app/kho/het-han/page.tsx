import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { EXPIRED_STORAGE_COLUMNS, STORAGE_KZBZ_OPTIONS, STORAGE_WZZT_OPTIONS, STORAGE_XSLKC_OPTIONS } from '@/lib/kho-grid';

export const dynamic = 'force-dynamic';

/** kho/het-han — Vật tư hết hạn (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
 title: 'Vật tư hết hạn', description: 'Vật tư sắp/đã hết hạn theo lô — đúng bản gốc.',
 action: 'ExpiredStorage', columns: EXPIRED_STORAGE_COLUMNS,
 searchFields: [{ name: 'keyWord', label: 'Từ khóa vật tư', placeholder: 'Phiên âm/Tên' }, { name: 'warehouseId', label: 'Kho', type: 'select', optionsAction: 'CurrentUserKfList', optionsValueKey: 'kfId', optionsTextKey: 'kfName', optionsEmptyLabel: 'Kho hiện tại (mặc định)', optionsAutoSelectFirst: true }, { name: 'lb', label: 'Loại', type: 'select', optionsAction: 'TypeTree', optionsValueKey: 'id', optionsTextKey: 'text' }, { name: 'kzbz', label: 'Trạng thái sử dụng', type: 'select', defaultValue: '1', options: STORAGE_KZBZ_OPTIONS }, { name: 'wzzt', label: 'Trạng thái vật tư', type: 'select', defaultValue: '1', options: STORAGE_WZZT_OPTIONS }, { name: 'xslkc', label: 'Hiển thị tồn kho bằng 0', type: 'select', defaultValue: '0', options: STORAGE_XSLKC_OPTIONS, optionsNoEmpty: true }, { name: 'mxyx', label: 'Chỉ tồn hiệu lực', type: 'checkbox', defaultValue: 'true', checkedValue: 'true', uncheckedValue: 'false' }],
 
}} />
    </Shell>
  );
}
