import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { WAREHOUSE_PRODUCT_COLUMNS, ZT_LABELS } from '@/lib/danh-muc-grid';

export const dynamic = 'force-dynamic';

/** kho-hang — Kho hàng (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Kho hàng', description: 'Đồng bộ vật tư kho, vật tư theo kho — đúng bản gốc.',
        action: 'WarehouseList', paged: false, searchFields: [{ name: 'keyWord', label: 'Từ khóa' }],
        columns: [{ key: 'name', label: 'Tên kho' }, { key: 'py', label: 'Mã tra nhanh' }, { key: 'address', label: 'Địa chỉ' }, { key: 'level', label: 'Cấp kho' }, { key: 'zt', label: 'Hiệu lực', format: ZT_LABELS }],
        submitAction: 'WarehouseSubmit',
        formFields: [{ name: 'name', label: 'Tên kho', required: true }, { name: 'py', label: 'Mã tra nhanh' }, { name: 'address', label: 'Địa chỉ', type: 'textarea' }, { name: 'level', label: 'Cấp kho', type: 'select', required: true, options: [{ value: '1', label: 'Cấp 1' }, { value: '2', label: 'Cấp 2' }, { value: '3', label: 'Cấp 3' }, { value: '4', label: 'Cấp 4' }, { value: '5', label: 'Cấp 5' }, { value: '6', label: 'Cấp 6' }] }, { name: 'parentId', label: 'Mã kho cha' }, { name: 'remark', label: 'Ghi chú', type: 'textarea' }, { name: 'isDefSyn', label: 'Đồng bộ mặc định', type: 'checkbox', defaultValue: '0' }, { name: 'zt', label: 'Trạng thái', type: 'select', defaultValue: '1', options: [{ value: '1', label: 'Hiệu lực' }, { value: '0', label: 'Không hiệu lực' }] }],
        deleteAction: 'WarehouseDelete',
        detailAction: 'WarehouseProducts', detailParam: 'warehouseId', detailColumns: WAREHOUSE_PRODUCT_COLUMNS,
      }} />
    </Shell>
  );
}
