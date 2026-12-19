import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { SUPPLIER_CONTACT_COLUMNS, SUPPLIER_TYPE_LABELS, ZT_LABELS } from '@/lib/danh-muc-grid';

export const dynamic = 'force-dynamic';

/** nha-cung-cap — Nhà cung cấp (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Nhà cung cấp', description: 'Nhà cung cấp vật tư, người liên hệ — đúng bản gốc.',
        action: 'SupplierList', searchFields: [{ name: 'keyWord', label: 'Từ khóa (mã/tên/py)' }],
        // dot-1605 cột đúng colModel Supplier/Index gốc (thiếu
        // supplierType formatter EnumSupplierType/zipCode/fax/
        // khhzh/CreatorCode/CreateTime; Last*/OrganizeId hidden).
        columns: [
          { key: 'supplierType', label: 'Loại công ty', format: SUPPLIER_TYPE_LABELS },
          { key: 'name', label: 'Tên nhà cung cấp' }, { key: 'address', label: 'Địa chỉ' },
          { key: 'zipCode', label: 'Mã bưu điện' }, { key: 'tel', label: 'Điện thoại' },
          { key: 'fax', label: 'Fax' }, { key: 'khh', label: 'Ngân hàng' },
          { key: 'khhzh', label: 'Số tài khoản ngân hàng' },
          { key: 'zt', label: 'Hiệu lực', format: ZT_LABELS },
          { key: 'CreatorCode', label: 'Người tạo' }, { key: 'CreateTime', label: 'Ngày tạo' },
        ],
        submitAction: 'SupplierSubmit',
        // dot-1605 form đúng Supplier/Form gốc: bổ sung zipCode
        // Mã bưu điện + jszq Chu kỳ thanh toán (entity/SupplierApp
        // nhận đủ, trước đây không sửa được qua Next), nhãn/thứ tự
        // gốc (Tên/Viết tắt đầu/Điện thoại công ty/Loại công ty
        // mặc định Distributor=2), zt checkbox Hiệu lực checked.
        // Tab Người liên hệ gốc: panel chi tiết SupplierContacts
        // bên dưới (thêm/sửa/xóa liên hệ chưa có ở Next).
        formFields: [
          { name: 'name', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' },
          { name: 'py', label: 'Viết tắt đầu', required: true },
          { name: 'zipCode', label: 'Mã bưu điện' },
          { name: 'tel', label: 'Điện thoại công ty' },
          { name: 'fax', label: 'Fax' }, { name: 'address', label: 'Địa chỉ' },
          { name: 'khh', label: 'Ngân hàng' },
          { name: 'khhzh', label: 'Số tài khoản ngân hàng' },
          { name: 'sh', label: 'Mã số thuế' },
          { name: 'jszq', label: 'Chu kỳ thanh toán' },
          { name: 'supplierType', label: 'Loại công ty', type: 'select', defaultValue: '2', options: [{ value: '0', label: 'Khác' }, { value: '1', label: 'Nhà sản xuất' }, { value: '2', label: 'Nhà phân phối' }] },
          { name: 'zt', label: 'Hiệu lực', type: 'checkbox', defaultValue: '1' },
        ],
        deleteAction: 'SupplierDelete',
        detailAction: 'SupplierContacts', detailParam: 'id', detailColumns: SUPPLIER_CONTACT_COLUMNS,
      }} />
    </Shell>
  );
}
