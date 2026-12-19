import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { HerpUpload } from '@/components/HerpUpload';
import { requireOperator } from '@/lib/require-operator';
import { LICENCE_COLUMNS } from '@/lib/danh-muc-grid';

export const dynamic = 'force-dynamic';

/** nha-cung-cap/giay-phep — Giấy phép nhà cung cấp (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  // dot-1589: Licence/Form gốc qxrq = hôm nay, sxrq = hôm nay +1 năm.
  const today = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const qxrqDefault = iso(today);
  const sxrqDefault = iso(new Date(today.getFullYear() + 1, today.getMonth(), today.getDate()));
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Giấy phép nhà cung cấp', description: 'Giấy phép loại giấy phép đối tượng thuộc — đúng bản gốc. Tải tệp đính kèm thật ở mục dưới.',
        action: 'LicenceList', columns: LICENCE_COLUMNS,
        searchFields: [{ name: 'keyWord', label: 'Từ khóa', placeholder: 'Số giấy phép/Tên đối tượng' }, { name: 'belongedId', label: 'Chủ thể giấy phép', type: 'select', optionsAction: 'LicenceBelongedSelect', optionsValueKey: 'id', optionsTextKey: 'text', optionsEmptyLabel: '==Chọn chủ thể==' }, { name: 'licenceTypeId', label: 'Loại giấy phép', type: 'select', optionsAction: 'LicenceTypeSelect', optionsValueKey: 'id', optionsTextKey: 'text', optionsEmptyLabel: '==Chọn loại==', optionsDependsOn: 'belongedId' }],
        submitAction: 'LicenceSubmit',
        // dot-1589 form đúng Licence/Form gốc: belongedId select
        // Getbelonged + licenceTypeId select GetlicenceType?belonged
        // phụ thuộc belongedId (changeBelonged nạp lại), không có ô
        // objectId (gốc chỉ objectName), qxrq/sxrq mặc định
        // hôm nay/+1 năm, zt checkbox Hiệu lực.
        formFields: [
          { name: 'belongedId', label: 'Chủ thể giấy phép', type: 'select', required: true, optionsAction: 'LicenceBelongedSelect', optionsValueKey: 'id', optionsTextKey: 'text', optionsEmptyLabel: '==Vui lòng chọn==', },
          { name: 'licenceTypeId', label: 'Loại giấy phép', type: 'select', required: true, optionsAction: 'LicenceTypeSelect', optionsValueKey: 'id', optionsTextKey: 'text', optionsEmptyLabel: '==Vui lòng chọn==', optionsDependsOn: 'belongedId' },
          { name: 'licenceNo', label: 'Số giấy phép', required: true, placeholder: 'Số giấy phép' },
          { name: 'objectName', label: 'Tên đối tượng', required: true, placeholder: 'Tên đối tượng giấy phép' },
          { name: 'qxrq', label: 'Ngày hiệu lực', type: 'date', required: true, defaultValue: qxrqDefault },
          { name: 'sxrq', label: 'Ngày hết hiệu lực', type: 'date', required: true, defaultValue: sxrqDefault },
          { name: 'zt', label: 'Hiệu lực', type: 'checkbox', defaultValue: '1' },
          { name: 'fileUrl', label: 'Đường dẫn tập tin đính kèm' },
        ],
        deleteAction: 'LicenceDelete',
      }} />
      <HerpUpload kind="licence" title="Tải tập tin giấy phép" accept=".jpg,.bmp,.png,.ppt,.pptx,.xls,.xlsx,.doc,.docx,.pdf" hint="Đúng bản gốc: jpg/bmp/png/ppt/pptx/xls/xlsx/doc/docx/pdf, tối đa 5MB. Đường dẫn trả về dán vào trường fileUrl của giấy phép." />
    </Shell>
  );
}
