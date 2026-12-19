import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { SUPPLIER_CONTACT_COLUMNS, ZT_LABELS } from '@/lib/danh-muc-grid';

export const dynamic = 'force-dynamic';

/** nha-cung-cap — Nhà cung cấp (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Nhà cung cấp', description: 'Nhà cung cấp vật tư, người liên hệ — đúng bản gốc.',
        action: 'SupplierList', searchFields: [{ name: 'keyWord', label: 'Từ khóa (mã/tên/py)' }],
        columns: [{ key: 'name', label: 'Tên nhà cung cấp' }, { key: 'py', label: 'Mã tra nhanh' }, { key: 'address', label: 'Địa chỉ' }, { key: 'tel', label: 'Điện thoại' }, { key: 'khh', label: 'Ngân hàng' }, { key: 'zt', label: 'Hiệu lực', format: ZT_LABELS }],
        submitAction: 'SupplierSubmit',
        formFields: [{ name: 'name', label: 'Tên nhà cung cấp', required: true }, { name: 'py', label: 'Mã tra nhanh', required: true }, { name: 'supplierType', label: 'Loại nhà cung cấp', type: 'select', defaultValue: '2', options: [{ value: '0', label: 'Khác' }, { value: '1', label: 'Nhà sản xuất' }, { value: '2', label: 'Nhà phân phối' }] }, { name: 'address', label: 'Địa chỉ' }, { name: 'tel', label: 'Điện thoại' }, { name: 'fax', label: 'Fax' }, { name: 'khh', label: 'Ngân hàng' }, { name: 'khhzh', label: 'Số tài khoản' }, { name: 'sh', label: 'Mã số thuế' }, { name: 'zt', label: 'Trạng thái', type: 'select', defaultValue: '1', options: [{ value: '1', label: 'Hiệu lực' }, { value: '0', label: 'Không hiệu lực' }] }],
        deleteAction: 'SupplierDelete',
        detailAction: 'SupplierContacts', detailParam: 'id', detailColumns: SUPPLIER_CONTACT_COLUMNS,
      }} />
    </Shell>
  );
}
