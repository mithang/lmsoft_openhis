import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { ZT_LABELS } from '@/lib/danh-muc-grid';

export const dynamic = 'force-dynamic';

/** vat-tu/don-vi — Đơn vị tính (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Đơn vị tính', description: 'Đơn vị tính vật tư — đúng bản gốc.',
        action: 'UnitList', searchFields: [{ name: 'keyWord', label: 'Từ khóa' }],
        columns: [{ key: 'name', label: 'Tên đơn vị' }, { key: 'remark', label: 'Ghi chú' }, { key: 'zt', label: 'Hiệu lực', format: ZT_LABELS }],
        submitAction: 'UnitSubmit',
        formFields: [{ name: 'name', label: 'Tên đơn vị', required: true }, { name: 'remark', label: 'Ghi chú' }, { name: 'zt', label: 'Trạng thái', type: 'select', defaultValue: '1', options: [{ value: '1', label: 'Hiệu lực' }, { value: '0', label: 'Không hiệu lực' }] }],
        deleteAction: 'UnitDelete',
      }} />
    </Shell>
  );
}
