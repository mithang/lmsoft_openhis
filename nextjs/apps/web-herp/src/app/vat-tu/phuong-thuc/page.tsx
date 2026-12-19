import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { CRKBZ_LABELS, ZT_LABELS } from '@/lib/danh-muc-grid';

export const dynamic = 'force-dynamic';

/** vat-tu/phuong-thuc — Phương thức nhập/xuất (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Phương thức nhập/xuất', description: 'Phương thức xuất/nhập kho — đúng bản gốc.',
        action: 'CrkfsList', searchFields: [{ name: 'keyWord', label: 'Từ khóa' }],
        // dot-1605 cột/form đúng ProductCrkfs Index/Form gốc:
        // nhãn Tên phương thức xuất/nhập kho + Người tạo/Thời
        // gian tạo/Sửa lần cuối/Thời gian sửa lần cuối; form thứ
        // tự crkbz (Cờ) trước crkfsmc, zt checkbox Hiệu lực.
        columns: [
          { key: 'crkfsmc', label: 'Tên phương thức xuất/nhập kho' },
          { key: 'crkbz', label: 'Cờ xuất/nhập kho', format: CRKBZ_LABELS },
          { key: 'zt', label: 'Hiệu lực', format: ZT_LABELS },
          { key: 'CreatorCode', label: 'Người tạo' }, { key: 'CreateTime', label: 'Thời gian tạo' },
          { key: 'LastModifierCode', label: 'Sửa lần cuối' }, { key: 'LastModifyTime', label: 'Thời gian sửa lần cuối' },
        ],
        submitAction: 'CrkfsSubmit',
        formFields: [
          { name: 'crkbz', label: 'Cờ', type: 'select', required: true, defaultValue: '0', options: [{ value: '0', label: 'Nhập kho' }, { value: '1', label: 'Xuất kho' }] },
          { name: 'crkfsmc', label: 'Tên phương thức', required: true, placeholder: 'Vui lòng nhập tên' },
          { name: 'zt', label: 'Hiệu lực', type: 'checkbox', defaultValue: '1' },
        ],
        deleteAction: 'CrkfsDelete',
      }} />
    </Shell>
  );
}
