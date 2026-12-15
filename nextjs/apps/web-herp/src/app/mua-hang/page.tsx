import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** mua-hang — Mua hàng (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Mua hàng', description: 'Phiếu mua hàng vật tư: truy vấn, chi tiết, xóa, đổi trạng thái — đúng PurchaseController gốc. Gửi lên hệ thống ngoài (Upload YY) chưa hỗ trợ qua API.',
        action: 'PurchaseGrid',
        searchFields: [{ name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }, { name: 'ddzt', label: 'Trạng thái đơn' }],
        detailAction: 'PurchaseDetailById', detailParam: 'cgId', idField: 'cgId',
        rowActions: [{ label: 'Xóa phiếu', action: 'PurchaseDelete', params: { cgId: 'cgId' }, confirm: 'Xóa phiếu mua này?' }],
      }} />
    </Shell>
  );
}
