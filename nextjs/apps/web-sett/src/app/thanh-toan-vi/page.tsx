import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-157: trang thật thay BlockedPanel, dữ liệu gốc qua Sett.API parity. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thanh toán ví (MicroPay)</h1>
      <p className="mt-1 text-sm text-slate-600">MicroPay gốc: đọc giao dịch ví thật (Order_PayInfo/Order_RefundInfo). Thanh toán/hoàn tiền qua cổng ví gốc stub SDK — trả lỗi rõ, không giả lập giao dịch tiền.</p>
      <SettParityPanel sections={[
        { title: 'Giao dịch thanh toán ví', action: 'MicroPay_MicroTradeQuery', autoLoad: true,
          fields: [{ name: 'out_trade_no', label: 'Mã giao dịch (out_trade_no)' }],
          columns: [{ key: 'OutTradeNo', label: 'Mã giao dịch' }, { key: 'TradeNo', label: 'Mã cổng' }, { key: 'Amount', label: 'Số tiền' }, { key: 'PayType', label: 'Loại' }, { key: 'PayStatus', label: 'Trạng thái' }, { key: 'OrderDate', label: 'Ngày' }] },
        { title: 'Giao dịch hoàn tiền ví', action: 'MicroPay_TradeRefundList', autoLoad: true,
          fields: [{ name: 'out_trade_no', label: 'Mã giao dịch (out_trade_no)' }],
          columns: [{ key: 'OutTradeNo', label: 'Mã giao dịch' }, { key: 'Amount', label: 'Số tiền hoàn' }, { key: 'RefundStatus', label: 'Trạng thái' }, { key: 'RefundReason', label: 'Lý do' }, { key: 'RefundDate', label: 'Ngày hoàn' }] },
        { title: 'Thanh toán ví (gốc stub cổng)', action: 'MicroPay_MicroPaySubmit',
          fields: [{ name: 'out_trade_no', label: 'Mã giao dịch' }, { name: 'total_amount', label: 'Tổng tiền', type: 'number', step: 'any' }, { name: 'auth_code', label: 'Mã xác thực' }],
          columns: [{ key: 'OutTradeNo', label: 'Mã giao dịch' }], submitLabel: 'Thanh toán' },
      ]} />
    </Shell>
  );
}
