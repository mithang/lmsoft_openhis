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
        // dot-1605 cột/form đúng ProductUnit Index/Form gốc:
        // cột Đơn vị + Người tạo/Thời gian tạo/Sửa lần cuối/Thời
        // gian sửa lần cuối; zt checkbox Hiệu lực checked thay
        // select Trạng thái tự chế, placeholder gốc.
        columns: [
          { key: 'name', label: 'Đơn vị' }, { key: 'remark', label: 'Ghi chú' },
          { key: 'zt', label: 'Hiệu lực', format: ZT_LABELS },
          { key: 'CreatorCode', label: 'Người tạo' }, { key: 'CreateTime', label: 'Thời gian tạo' },
          { key: 'LastModifierCode', label: 'Sửa lần cuối' }, { key: 'LastModifyTime', label: 'Thời gian sửa lần cuối' },
        ],
        submitAction: 'UnitSubmit',
        formFields: [
          { name: 'name', label: 'Tên đơn vị', required: true, placeholder: 'Vui lòng nhập tên' },
          { name: 'remark', label: 'Ghi chú' },
          { name: 'zt', label: 'Hiệu lực', type: 'checkbox', defaultValue: '1' },
        ],
        deleteAction: 'UnitDelete',
      }} />
    </Shell>
  );
}
