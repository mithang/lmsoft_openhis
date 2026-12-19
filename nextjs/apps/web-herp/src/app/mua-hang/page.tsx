import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { PURCHASE_COLUMNS, PURCHASE_DETAIL_COLUMNS } from '@/lib/mua-hang';

export const dynamic = 'force-dynamic';

/** mua-hang — Mua hàng (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Mua hàng', description: 'Phiếu mua hàng vật tư: truy vấn, chi tiết, xóa, đổi trạng thái — đúng bản gốc. Gửi lên hệ thống ngoài chưa hỗ trợ qua API.',
        action: 'PurchaseGrid',
        searchFields: [{ name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }, { name: 'ddzt', label: 'Trạng thái đơn' }],
        columns: PURCHASE_COLUMNS, detailAction: 'PurchaseDetailById', detailParam: 'cgId', detailColumns: PURCHASE_DETAIL_COLUMNS, idField: 'cgId',
        rowActions: [{ label: 'Xóa phiếu', action: 'PurchaseDelete', params: { cgId: 'cgId' }, confirm: 'Xóa phiếu mua này?' }],
      }} />
    </Shell>
  );
}
