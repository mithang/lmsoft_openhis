import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { OrderSearch } from '@/components/OrderSearch';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /don-hang — Tra cứu đơn hàng.
 * Gốc .NET: không có controller đơn hàng riêng trong Sett Web (đơn hàng nằm ở
 * Sett.API OrderCenter). Tra cứu ở đây là DỮ LIỆU THẬT qua Sett.API 7002
 * (OrderQuery, không cần JWT — đã probe live: demo chưa có đơn hàng nào nên
 * không có đơn khớp là kết quả đúng). Thanh toán qua engine gốc chưa port (SETT_ENGINE_NOT_PORTED) + cần quyết ghi riêng.
 */
export default async function DonHangPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tra cứu đơn hàng</h1>
      <p className="mt-1 text-sm text-slate-600">Tra cứu đơn hàng thật từ Sett.API (OrderCenter/OrderQuery). Demo chưa có đơn hàng nào — không có đơn khớp là kết quả đúng.</p>
      <OrderSearch />
      {/* dot-158: danh sách đơn order_info thật qua parity (đọc) */}
      <SettParityPanel sections={[
        { title: 'Danh sách đơn hàng (order_info)', action: 'Order_GetList', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Số đơn/thẻ/lượt khám' }],
          columns: [{ key: 'OrderNo', label: 'Số đơn' }, { key: 'OrderType', label: 'Loại' }, { key: 'CardNo', label: 'Thẻ' }, { key: 'VisitNo', label: 'Lượt khám' }, { key: 'OrderStu', label: 'Trạng thái' }, { key: 'OrderAmt', label: 'Số tiền' }, { key: 'PayFee', label: 'Đã trả' }] },
        { title: 'Giao dịch ví (MicroPay đọc)', action: 'MicroPay_MicroTradeQuery',
          fields: [{ name: 'keyword', label: 'Mã giao dịch' }],
          columns: [{ key: 'OutTradeNo', label: 'Mã đơn ví' }, { key: 'Amount', label: 'Số tiền' }, { key: 'PayStatus', label: 'Trạng thái' }, { key: 'CreateTime', label: 'Thời gian' }] },
      ]} />
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Thanh toán qua engine Sett gốc chưa port (SETT_ENGINE_NOT_PORTED)"
        endpoint="Sett.API 7002 — POST api/OrderCenter/OrderCreate, PayOrder, PayOutpOrder, PayInHosOrder, LockerApply"
        unlock="Engine thanh toán gốc (OrderCreate/PayOrder/PayOutpOrder/PayInHosOrder/LockerApply) chưa port sang parity (SETT_ENGINE_NOT_PORTED) và ghi tiền thật cần quyết ghi riêng — vòng này không gọi live, không giả lập thanh toán."
      />
    </Shell>
  );
}
