import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { CARRY_OVER_COLUMNS } from '@/lib/kho-grid';

export const dynamic = 'force-dynamic';

/** kho/ket-chuyen — Kết chuyển kho (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Kết chuyển kho', description: 'Kết chuyển tồn kho kỳ — đúng bản gốc.',
        action: 'CarryOverDetail', columns: CARRY_OVER_COLUMNS,
        searchFields: [{ name: 'jzsj', label: 'Thời điểm kết chuyển', placeholder: 'yyyy-MM-dd HH:mm:ss' }, { name: 'keyWork', label: 'Từ khóa' }],
        toolbarActions: [
          { label: 'Lần kết chuyển cuối', action: 'LastCarryTime' },
          { label: 'Kết chuyển ngay', action: 'CarryOverProduct', confirm: 'Thực hiện kết chuyển kho? Thao tác này ghi dữ liệu kỳ mới.' },
        ],
      }} />
    </Shell>
  );
}
