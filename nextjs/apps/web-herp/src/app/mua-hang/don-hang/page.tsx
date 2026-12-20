import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { ORDER_COLUMNS, ORDER_DETAIL_COLUMNS, ORDER_TYPE_OPTIONS, herpPurchaseSearchDates } from '@/lib/mua-hang';

export const dynamic = 'force-dynamic';

/** mua-hang/don-hang — Đơn mua hàng (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  // dot-1663 đúng PurchaseOrderQuery gốc: orderType Tất cả=-1
  // (assembleParam '' -> -1), orderProcess ẩn display:none
  // luôn gửi -2, kssj đầu tháng/jssj hôm nay (BFF cuối ngày).
  // Trước thiếu orderType/orderProcess nên backend ?? 0/0 chỉ
  // hiện phiếu lưu tạm chờ xử lý, ngày trống hiện mọi thời gian.
  const { firstOfMonth, today } = herpPurchaseSearchDates();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Đơn mua hàng', description: 'Đơn mua từ kế hoạch đã duyệt, duyệt đơn — đúng bản gốc.',
        action: 'OrderInfo', fixedParams: { orderProcess: '-2' },
        searchFields: [{ name: 'orderNo', label: 'Số đơn', placeholder: 'Số đơn mua sắm' }, { name: 'orderType', label: 'Loại đơn hàng', type: 'select', defaultValue: '-1', optionsNoEmpty: true, options: ORDER_TYPE_OPTIONS }, { name: 'kssj', label: 'Từ ngày', type: 'date', defaultValue: firstOfMonth }, { name: 'jssj', label: 'Đến ngày', type: 'date', defaultValue: today }],
        columns: ORDER_COLUMNS, detailAction: 'OrderDetailGroup', detailParam: 'orderNo', idField: 'orderNo', detailColumns: ORDER_DETAIL_COLUMNS,
      }} />
    </Shell>
  );
}
