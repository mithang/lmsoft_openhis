import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /quyet-toan-ra-vien — Quyết toán ra viện.
 * Gốc .NET: DischargeSettleController.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quyết toán ra viện</h1>
      <p className="mt-1 text-sm text-slate-600">Quyết toán ra viện, duyệt bảo hiểm, in hóa đơn (DischargeSettle / Settlement).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB Sett nội bộ — DischargeSettle (quyết toán ra viện) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
      />
      <BlockedActionForm
        fields={[{"name": "zyh", "label": "Số nội trú (zyh)", "type": "text"}, {"name": "xm", "label": "Họ tên (xm)", "type": "text"}, {"name": "cyrq", "label": "Ngày ra viện (cyrq)", "type": "date"}, {"name": "zje", "label": "Tổng tiền (zje)", "type": "text"}]}
        submitLabel="Quyết toán"
        kind="BLOCKED-NO-API"
        endpoint="DB Sett nội bộ — DischargeSettle (quyết toán ra viện) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
