import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** nha-cung-cap/giay-phep — Giấy phép nhà cung cấp (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Giấy phép nhà cung cấp', description: 'Giấy phép / loại giấy phép / đối tượng thuộc — đúng LicenceController gốc. Tải file đính kèm chưa hỗ trợ qua API (ghi rõ, không giả lập).',
        action: 'LicenceList',
        searchFields: [{ name: 'keyWord', label: 'Từ khóa' }, { name: 'belongedId', label: 'ID đối tượng thuộc' }, { name: 'licenceTypeId', label: 'ID loại giấy phép' }],
        submitAction: 'LicenceSubmit',
        formFields: [{ name: 'objectName', label: 'Tên đối tượng', required: true }, { name: 'objectId', label: 'ID đối tượng' }, { name: 'belongedId', label: 'ID nhóm thuộc' }, { name: 'licenceTypeId', label: 'ID loại giấy phép' }, { name: 'licenceNo', label: 'Số giấy phép' }, { name: 'qxrq', label: 'Ngày hiệu lực', type: 'date' }, { name: 'sxrq', label: 'Ngày hết hạn', type: 'date' }, { name: 'zt', label: 'Trạng thái (1/0)' }],
        deleteAction: 'LicenceDelete',
      }} />
    </Shell>
  );
}
