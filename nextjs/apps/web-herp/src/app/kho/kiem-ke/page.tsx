import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { INVENTORY_COLUMNS } from '@/lib/kho-grid';

export const dynamic = 'force-dynamic';

/**
 * kho/kiem-ke — Kiểm kê kho (dot-146: dữ liệu thật qua Herp.API bọc logic gốc).
 * dot-1429: InventoryQueryList đòi param.pdId>0 lồng trong
 * InventorySearchDTO (pdId/pdsj/keyWord/wzzt/lb/kcxs) — kssj/jssj phẳng
 * cũ bị bỏ, lưới luôn rỗng. Gốc InventoryQuery/InventoryAction chọn
 * phiếu ở ddlRQ (GetPdsj: value pdId, text pdsj) + txtSRM keyWord;
 * Cancel/EndInventory gửi pdId của phiếu đã chọn, không phải của dòng
 * (VInventoryInfoEntity không có pdId). BFF bọc pdId/keyWord vào param;
 * warehouseId giữ phẳng ở request base (residual riêng).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Kiểm kê kho', description: 'Bắt đầu/lưu/hủy/kết thúc kiểm kê, truy vấn phiếu kiểm kê — đúng bản gốc.',
        action: 'InventoryQueryList', columns: INVENTORY_COLUMNS,
        searchFields: [{ name: 'warehouseId', label: 'Mã kho' }, { name: 'pdId', label: 'Mã phiếu kiểm kê', type: 'number', placeholder: 'pdId từ Ngày kiểm kê' }, { name: 'keyWord', label: 'Từ khóa vật tư', placeholder: 'Tên vật tư/Phiên âm' }],
        toolbarActions: [{ label: 'Ngày kiểm kê', action: 'InventoryDates' }, { label: 'Bắt đầu kiểm kê', action: 'StartInventory', confirm: 'Bắt đầu đợt kiểm kê mới?' }],
        rowActions: [
          { label: 'Hủy kiểm kê', action: 'CancelInventory', paramsFromSearch: { pdId: 'pdId' }, numberParams: ['pdId'], confirm: 'Hủy phiếu kiểm kê này?' },
          { label: 'Kết thúc kiểm kê', action: 'EndInventory', params: { autoCarryDown: '=0' }, paramsFromSearch: { pdId: 'pdId' }, numberParams: ['pdId'], confirm: 'Kết thúc kiểm kê?' },
        ],
      }} />
    </Shell>
  );
}
