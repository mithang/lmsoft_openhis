import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** nha-cung-cap — Nhà cung cấp (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Nhà cung cấp', description: 'Nhà cung cấp vật tư, người liên hệ — đúng SupplierController gốc.',
        action: 'SupplierList', searchFields: [{ name: 'keyWord', label: 'Từ khóa (mã/tên/py)' }],
        columns: [{ key: 'name', label: 'Tên nhà cung cấp' }, { key: 'py', label: 'Mã tra nhanh' }, { key: 'address', label: 'Địa chỉ' }, { key: 'tel', label: 'Điện thoại' }, { key: 'khh', label: 'Ngân hàng' }, { key: 'zt', label: 'Trạng thái' }],
        submitAction: 'SupplierSubmit',
        formFields: [{ name: 'name', label: 'Tên nhà cung cấp', required: true }, { name: 'py', label: 'Mã tra nhanh', required: true }, { name: 'supplierType', label: 'Loại nhà cung cấp' }, { name: 'address', label: 'Địa chỉ' }, { name: 'tel', label: 'Điện thoại' }, { name: 'fax', label: 'Fax' }, { name: 'khh', label: 'Ngân hàng' }, { name: 'khhzh', label: 'Số tài khoản' }, { name: 'sh', label: 'Mã số thuế' }, { name: 'zt', label: 'Trạng thái (1/0)' }],
        deleteAction: 'SupplierDelete',
        detailAction: 'SupplierContacts', detailParam: 'id',
      }} />
    </Shell>
  );
}
