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
        // dot-1605 cột/form đúng ProductType Index/Form gốc:
        // bổ sung Sửa lần cuối/Thời gian sửa lần cuối, thứ tự ô
        // form parentId/name/remark/px, zt checkbox Hiệu lực
        // checked thay select Trạng thái, placeholder gốc.
        columns: [
          { key: 'name', label: 'Đơn vị' }, { key: 'remark', label: 'Ghi chú' },
          { key: 'zt', label: 'Hiệu lực', format: ZT_LABELS },
          { key: 'CreatorCode', label: 'Người tạo' }, { key: 'CreateTime', label: 'Thời gian tạo' },
          { key: 'LastModifierCode', label: 'Sửa lần cuối' }, { key: 'LastModifyTime', label: 'Thời gian sửa lần cuối' },
        ],
        submitAction: 'TypeSubmit',
        formFields: [
          { name: 'parentId', label: 'Cấp trên', type: 'select', optionsAction: 'TypeTree', optionsValueKey: 'id', optionsTextKey: 'text', optionsEmptyLabel: '==Vui lòng chọn==' },
          { name: 'name', label: 'Tên loại', required: true, placeholder: 'Vui lòng nhập tên' },
          { name: 'remark', label: 'Ghi chú' },
          { name: 'px', label: 'Thứ tự', type: 'number', integer: true, placeholder: 'Vui lòng nhập thứ tự' },
          { name: 'zt', label: 'Hiệu lực', type: 'checkbox', defaultValue: '1' },
        ],
        deleteAction: 'TypeDelete',
      }} />
    </Shell>
  );
}
