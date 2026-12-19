import { Shell } from '@/components/Shell';
import { KiemKeClient } from '@/components/KiemKeClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * kho/kiem-ke — Kiểm kê kho (dot-1314: dropdown đợt kiểm kê InventoryDates
 * cấp pdId đúng gốc InventoryAction; dot-1320: sửa deptSjsl/minSjsl + Lưu
 * SaveInventory diff bản nạp; component riêng vì HerpGridView generic
 * không nạp options từ action và không có ô sửa.)
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <KiemKeClient />
    </Shell>
  );
}
