import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { ZT_LABELS } from '@/lib/danh-muc-grid';

export const dynamic = 'force-dynamic';

/** vat-tu/loai — Loại vật tư (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Loại vật tư', description: 'Cây loại vật tư — đúng bản gốc.',
        action: 'TypeList', paged: false,
        searchFields: [{ name: 'keyWord', label: 'Từ khóa' }],
        columns: [{ key: 'name', label: 'Tên loại' }, { key: 'remark', label: 'Ghi chú' }, { key: 'zt', label: 'Hiệu lực', format: ZT_LABELS }, { key: 'CreatorCode', label: 'Người tạo' }, { key: 'CreateTime', label: 'Thời gian tạo' }],
        submitAction: 'TypeSubmit',
        formFields: [{ name: 'parentId', label: 'Cấp trên', type: 'select', optionsAction: 'TypeTree', optionsValueKey: 'id', optionsTextKey: 'text', optionsEmptyLabel: '==Vui lòng chọn==' }, { name: 'name', label: 'Tên loại', required: true }, { name: 'px', label: 'Thứ tự', type: 'number' }, { name: 'remark', label: 'Ghi chú' }, { name: 'zt', label: 'Trạng thái', type: 'select', defaultValue: '1', options: [{ value: '1', label: 'Hiệu lực' }, { value: '0', label: 'Không hiệu lực' }] }],
        deleteAction: 'TypeDelete',
      }} />
    </Shell>
  );
}
