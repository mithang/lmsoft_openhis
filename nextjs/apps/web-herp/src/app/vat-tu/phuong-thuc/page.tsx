import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** vat-tu/phuong-thuc — Phương thức nhập/xuất (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Phương thức nhập/xuất', description: 'Phương thức xuất/nhập kho (wz_crkfs) — đúng ProductCrkfsController gốc.',
        action: 'CrkfsList', searchFields: [{ name: 'keyWord', label: 'Từ khóa' }],
        columns: [{ key: 'crkfsmc', label: 'Tên phương thức' }, { key: 'crkbz', label: 'Dấu X/N' }, { key: 'zt', label: 'Trạng thái' }],
        submitAction: 'CrkfsSubmit',
        formFields: [{ name: 'crkfsmc', label: 'Tên phương thức', required: true }, { name: 'crkbz', label: 'Cờ nhập/xuất kho', type: 'select', required: true, defaultValue: '0', options: [{ value: '0', label: 'Nhập kho' }, { value: '1', label: 'Xuất kho' }] }, { name: 'zt', label: 'Trạng thái', type: 'select', defaultValue: '1', options: [{ value: '1', label: 'Hiệu lực' }, { value: '0', label: 'Không hiệu lực' }] }],
        deleteAction: 'CrkfsDelete',
      }} />
    </Shell>
  );
}
