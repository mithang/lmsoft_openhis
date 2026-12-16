import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** kho-hang — Kho hàng (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Kho hàng', description: 'Kho, đồng bộ vật tư kho, vật tư theo kho — đúng WarehouseController gốc.',
        action: 'WarehouseList', paged: false, searchFields: [{ name: 'keyWord', label: 'Từ khóa' }],
        columns: [{ key: 'name', label: 'Tên kho' }, { key: 'py', label: 'Mã tra nhanh' }, { key: 'address', label: 'Địa chỉ' }, { key: 'level', label: 'Cấp kho' }, { key: 'zt', label: 'Trạng thái' }],
        submitAction: 'WarehouseSubmit',
        formFields: [{ name: 'name', label: 'Tên kho', required: true }, { name: 'py', label: 'Mã tra nhanh' }, { name: 'address', label: 'Địa chỉ' }, { name: 'level', label: 'Cấp kho', required: true }, { name: 'parentId', label: 'ID kho cha' }, { name: 'remark', label: 'Ghi chú' }, { name: 'zt', label: 'Trạng thái (1/0)' }],
        deleteAction: 'WarehouseDelete',
        detailAction: 'WarehouseProducts', detailParam: 'warehouseId',
      }} />
    </Shell>
  );
}
