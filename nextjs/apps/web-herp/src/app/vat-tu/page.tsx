import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { HerpUpload } from '@/components/HerpUpload';
import { requireOperator } from '@/lib/require-operator';
import { PRODUCT_UNIT_COLUMNS, ZT_LABELS } from '@/lib/danh-muc-grid';

export const dynamic = 'force-dynamic';

/** vat-tu — Danh mục vật tư (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Danh mục vật tư',
        description: 'Cứu, thêm/sửa/xóa vật tư, kiểm tra trùng mã, xem đơn vị đi kèm — đúng bản gốc.',
        action: 'ProductList',
        searchFields: [{ name: 'keyWord', label: 'Từ khóa (mã/tên/py)' }, { name: 'lb', label: 'Loại', type: 'select', optionsAction: 'TypeTree', optionsValueKey: 'id', optionsTextKey: 'text' }, { name: 'zt', label: 'Trạng thái', type: 'select', options: [{ value: '1', label: 'Đang dùng' }, { value: '0', label: 'Ngừng dùng' }] }],
        columns: [{ key: 'productCode', label: 'Mã vật tư' }, { key: 'name', label: 'Tên vật tư' }, { key: 'py', label: 'Mã tra nhanh' }, { key: 'gg', label: 'Quy cách' }, { key: 'brand', label: 'Nhãn hiệu' }, { key: 'supplierName', label: 'Nhà cung cấp' }, { key: 'jj', label: 'Giá nhập' }, { key: 'lsj', label: 'Giá bán lẻ' }, { key: 'zt', label: 'Hiệu lực', format: ZT_LABELS }],
        submitAction: 'ProductSubmit',
        formFields: [
          { name: 'productCode', label: 'Mã vật tư', required: true }, { name: 'name', label: 'Tên vật tư', required: true },
          { name: 'typeId', label: 'Mã loại vật tư', required: true }, { name: 'py', label: 'Mã tra nhanh', required: true },
          { name: 'gg', label: 'Quy cách' }, { name: 'brand', label: 'Nhãn hiệu' }, { name: 'zczh', label: 'Số đăng ký' },
          { name: 'supplierId', label: 'Mã nhà cung cấp' }, { name: 'minUnit', label: 'Đơn vị nhỏ nhất', required: true },
          { name: 'jj', label: 'Giá nhập', type: 'number', required: true }, { name: 'lsj', label: 'Giá bán lẻ', type: 'number', required: true },
          { name: 'zt', label: 'Trạng thái', type: 'select', defaultValue: '1', options: [{ value: '1', label: 'Hiệu lực' }, { value: '0', label: 'Không hiệu lực' }] }, { name: 'imageUrl', label: 'Đường dẫn ảnh' }, { name: 'sffy', label: 'Tái sử dụng', type: 'checkbox', defaultValue: '0' }, { name: 'sfgt', label: 'Theo ca mổ', type: 'checkbox', defaultValue: '0' }, { name: 'sflkc', label: 'Cho phép tồn kho 0', type: 'checkbox', defaultValue: '0' }, { name: 'iswzsame', label: 'Vật tư tiêu hao', type: 'checkbox', defaultValue: '0' },
        ],
        deleteAction: 'ProductDelete',
        detailAction: 'ProductUnits', detailParam: 'productId', detailColumns: PRODUCT_UNIT_COLUMNS,
        toolbarActions: [{ label: 'Sinh mã vật tư', action: 'ProductCode' }],
      }} />
      <HerpUpload kind="product" title="Tải ảnh vật tư" accept=".jpg,.bmp,.png" hint="Đúng bản gốc: ảnh jpg/bmp/png, tối đa 5MB. Đường dẫn trả về dán vào trường imageUrl của vật tư." />
    </Shell>
  );
}
