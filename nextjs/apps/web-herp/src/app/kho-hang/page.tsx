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
        // dot-1589 form đúng Warehouse/Form gốc: parentId select
        // GetPatientTreeSelectJson ('' ==Vui lòng chọn==, nhãn Cấp
        // trên) -> WarehouseTypeTree id/text, bổ sung px Thứ tự,
        // py bắt buộc, level '' ==Vui lòng chọn==, zt/isDefSyn
        // checkbox Tùy chọn.
        // dot-1625 tab Khoa phòng/Nhân sự gốc: cây checkbox
        // GetDeptmentSelecotrTree/GetStaffSelecotrTree ->
        // WarehouseDeptTree/WarehouseStaffTree (checkstate theo
        // rel kho), Lưu gửi departmentIds/staffghs CSV như
        // AcceptClick gốc; trước đây không gửi nên sửa kho xóa
        // sạch rel khoa/nhân sự phía backend.
        formFields: [
          { name: 'parentId', label: 'Cấp trên', type: 'select', optionsAction: 'WarehouseTypeTree', optionsValueKey: 'id', optionsTextKey: 'text', optionsEmptyLabel: '==Vui lòng chọn==' },
          { name: 'name', label: 'Tên', required: true, placeholder: 'Nhập tên' },
          { name: 'py', label: 'Viết tắt đầu', required: true },
          { name: 'level', label: 'Cấp', type: 'select', required: true, optionsEmptyLabel: '==Vui lòng chọn==', options: [{ value: '1', label: 'Cấp 1' }, { value: '2', label: 'Cấp 2' }, { value: '3', label: 'Cấp 3' }, { value: '4', label: 'Cấp 4' }, { value: '5', label: 'Cấp 5' }, { value: '6', label: 'Cấp 6' }] },
          { name: 'px', label: 'Thứ tự', type: 'number', integer: true, placeholder: 'Nhập thứ tự' },
          { name: 'zt', label: 'Hiệu lực', type: 'checkbox', defaultValue: '1' },
          { name: 'isDefSyn', label: 'Đồng bộ mặc định', type: 'checkbox', defaultValue: '0' },
          { name: 'address', label: 'Địa chỉ', type: 'textarea' },
          { name: 'remark', label: 'Ghi chú', type: 'textarea' },
        ],
        formCheckTrees: [
          { name: 'departmentIds', label: 'Khoa phòng', action: 'WarehouseDeptTree' },
          { name: 'staffghs', label: 'Nhân sự', action: 'WarehouseStaffTree' },
        ],
        deleteAction: 'WarehouseDelete',
        detailAction: 'WarehouseProducts', detailParam: 'warehouseId', detailColumns: WAREHOUSE_PRODUCT_COLUMNS,
      }} />
    </Shell>
  );
}
