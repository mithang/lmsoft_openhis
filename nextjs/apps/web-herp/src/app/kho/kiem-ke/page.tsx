import { Shell } from '@/components/Shell';
import { KiemKeClient } from '@/components/KiemKeClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * kho/kiem-ke — Kiểm kê kho (dot-1314: dropdown đợt kiểm kê InventoryDates
 * cấp pdId đúng gốc InventoryAction; component riêng vì HerpGridView
 * generic không nạp options từ action. Lưu số thực tế chưa chuyển đổi.)
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <KiemKeClient />
    </Shell>
  );
}
