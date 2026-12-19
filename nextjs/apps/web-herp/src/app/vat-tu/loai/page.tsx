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
        columns: [{ key: 'name', label: 'Tên loại' }, { key: 'parentId', label: 'Loại cha' }, { key: 'px', label: 'Thứ tự' }, { key: 'remark', label: 'Ghi chú' }, { key: 'zt', label: 'Hiệu lực', format: ZT_LABELS }],
        submitAction: 'TypeSubmit',
        formFields: [{ name: 'name', label: 'Tên loại', required: true }, { name: 'parentId', label: 'Mã loại cha' }, { name: 'px', label: 'Thứ tự', type: 'number' }, { name: 'remark', label: 'Ghi chú' }, { name: 'zt', label: 'Trạng thái', type: 'select', defaultValue: '1', options: [{ value: '1', label: 'Hiệu lực' }, { value: '0', label: 'Không hiệu lực' }] }],
        deleteAction: 'TypeDelete',
      }} />
    </Shell>
  );
}
