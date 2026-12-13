import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /thanh-toan-vi — Thanh toán ví (MicroPay).
 * Gốc .NET: MicroPayController.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thanh toán ví (MicroPay)</h1>
      <p className="mt-1 text-sm text-slate-600">Thanh toán ví điện tử, tra cứu / hoàn tiền giao dịch (MicroPay): mã giao dịch (out_trade_no), tổng tiền (total_amount).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB Sett nội bộ — MicroPay (thanh toán ví) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
      />
      <BlockedActionForm
        fields={[{"name": "out_trade_no", "label": "Mã giao dịch (out_trade_no)", "type": "text"}, {"name": "total_amount", "label": "Tổng tiền (total_amount)", "type": "text"}, {"name": "auth_code", "label": "Mã xác thực thanh toán (auth_code)", "type": "text"}, {"name": "patid", "label": "Mã bệnh nhân (patid)", "type": "text"}]}
        submitLabel="Tra cứu giao dịch"
        kind="BLOCKED-NO-API"
        endpoint="DB Sett nội bộ — MicroPay (thanh toán ví) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
