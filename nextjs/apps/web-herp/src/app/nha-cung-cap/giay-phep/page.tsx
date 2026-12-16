import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { HerpUpload } from '@/components/HerpUpload';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** nha-cung-cap/giay-phep — Giấy phép nhà cung cấp (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Giấy phép nhà cung cấp', description: 'Giấy phép / loại giấy phép / đối tượng thuộc — đúng LicenceController gốc. Tải file đính kèm thật ở mục dưới (dot-164, đúng LicLicenceApp.UploadFile gốc).',
        action: 'LicenceList',
        searchFields: [{ name: 'keyWord', label: 'Từ khóa' }, { name: 'belongedId', label: 'ID đối tượng thuộc' }, { name: 'licenceTypeId', label: 'ID loại giấy phép' }],
        submitAction: 'LicenceSubmit',
        formFields: [{ name: 'objectName', label: 'Tên đối tượng', required: true }, { name: 'objectId', label: 'ID đối tượng' }, { name: 'belongedId', label: 'ID nhóm thuộc', required: true }, { name: 'licenceTypeId', label: 'ID loại giấy phép', required: true }, { name: 'licenceNo', label: 'Số giấy phép', required: true }, { name: 'qxrq', label: 'Ngày hiệu lực', type: 'date', required: true }, { name: 'sxrq', label: 'Ngày hết hạn', type: 'date', required: true }, { name: 'zt', label: 'Trạng thái', type: 'select', defaultValue: '1', options: [{ value: '1', label: 'Hiệu lực' }, { value: '0', label: 'Không hiệu lực' }] }, { name: 'fileUrl', label: 'Đường dẫn file đính kèm (fileUrl)' }],
        deleteAction: 'LicenceDelete',
      }} />
      <HerpUpload kind="licence" title="Tải file giấy phép" accept=".jpg,.bmp,.png,.ppt,.pptx,.xls,.xlsx,.doc,.docx,.pdf" hint="Đúng LicLicenceApp.UploadFile gốc: jpg/bmp/png/ppt/pptx/xls/xlsx/doc/docx/pdf, tối đa 5MB. Đường dẫn trả về dán vào trường fileUrl của giấy phép." />
    </Shell>
  );
}
