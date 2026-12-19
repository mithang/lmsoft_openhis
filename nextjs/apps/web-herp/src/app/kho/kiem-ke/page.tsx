import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { INVENTORY_COLUMNS } from '@/lib/kho-grid';

export const dynamic = 'force-dynamic';

/** kho/kiem-ke — Kiểm kê kho (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Kiểm kê kho', description: 'Bắt đầu/lưu/hủy/kết thúc kiểm kê, truy vấn phiếu kiểm kê — đúng bản gốc.',
        action: 'InventoryQueryList', columns: INVENTORY_COLUMNS,
        searchFields: [{ name: 'warehouseId', label: 'Mã kho' }, { name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }],
        toolbarActions: [{ label: 'Ngày kiểm kê', action: 'InventoryDates' }, { label: 'Bắt đầu kiểm kê', action: 'StartInventory', confirm: 'Bắt đầu đợt kiểm kê mới?' }],
        rowActions: [
          { label: 'Hủy kiểm kê', action: 'CancelInventory', params: { pdId: 'pdId' }, confirm: 'Hủy phiếu kiểm kê này?' },
          { label: 'Kết thúc kiểm kê', action: 'EndInventory', params: { pdId: 'pdId', autoCarryDown: '=0' }, confirm: 'Kết thúc kiểm kê?' },
        ],
      }} />
    </Shell>
  );
}
