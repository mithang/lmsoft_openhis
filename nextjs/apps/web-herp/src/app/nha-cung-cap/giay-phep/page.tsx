import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { HerpUpload } from '@/components/HerpUpload';
import { requireOperator } from '@/lib/require-operator';
import { LICENCE_COLUMNS } from '@/lib/danh-muc-grid';

export const dynamic = 'force-dynamic';

/** nha-cung-cap/giay-phep — Giấy phép nhà cung cấp (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Giấy phép nhà cung cấp', description: 'Giấy phép loại giấy phép đối tượng thuộc — đúng bản gốc. Tải tệp đính kèm thật ở mục dưới.',
        action: 'LicenceList', columns: LICENCE_COLUMNS,
        searchFields: [{ name: 'keyWord', label: 'Từ khóa', placeholder: 'Số giấy phép/Tên đối tượng' }, { name: 'belongedId', label: 'Chủ thể giấy phép', type: 'select', optionsAction: 'LicenceBelongedSelect', optionsValueKey: 'id', optionsTextKey: 'text', optionsEmptyLabel: '==Chọn chủ thể==' }, { name: 'licenceTypeId', label: 'Loại giấy phép', type: 'select', optionsAction: 'LicenceTypeSelect', optionsValueKey: 'id', optionsTextKey: 'text', optionsEmptyLabel: '==Chọn loại==', optionsDependsOn: 'belongedId' }],
        submitAction: 'LicenceSubmit',
        formFields: [{ name: 'objectName', label: 'Tên đối tượng', required: true }, { name: 'objectId', label: 'Mã đối tượng' }, { name: 'belongedId', label: 'Mã nhóm thuộc', required: true }, { name: 'licenceTypeId', label: 'Mã loại giấy phép', required: true }, { name: 'licenceNo', label: 'Số giấy phép', required: true }, { name: 'qxrq', label: 'Ngày hiệu lực', type: 'date', required: true }, { name: 'sxrq', label: 'Ngày hết hạn', type: 'date', required: true }, { name: 'zt', label: 'Trạng thái', type: 'select', defaultValue: '1', options: [{ value: '1', label: 'Hiệu lực' }, { value: '0', label: 'Không hiệu lực' }] }, { name: 'fileUrl', label: 'Đường dẫn tập tin đính kèm' }],
        deleteAction: 'LicenceDelete',
      }} />
      <HerpUpload kind="licence" title="Tải tập tin giấy phép" accept=".jpg,.bmp,.png,.ppt,.pptx,.xls,.xlsx,.doc,.docx,.pdf" hint="Đúng bản gốc: jpg/bmp/png/ppt/pptx/xls/xlsx/doc/docx/pdf, tối đa 5MB. Đường dẫn trả về dán vào trường fileUrl của giấy phép." />
    </Shell>
  );
}
