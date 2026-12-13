import { Shell } from '@/components/Shell';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /thu-ngan-ngoai-tru — Thu ngân ngoại trú.
 * Gốc .NET: OutpatChargeController.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thu ngân ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">Thu phí khám/chữa bệnh ngoại trú (OutpatCharge): phí khám (ghf), phí điều trị (zlf), tiền mặt/chuyển khoản (zffs). Số tiền nhập theo vi-VN: 37,5 không thành 375.</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB Sett nội bộ — OutpatCharge (thu phí ngoại trú) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
      />
      <BlockedActionForm
        fields={[{"name": "mzh", "label": "Số khám bệnh (mzh)", "type": "text"}, {"name": "xm", "label": "Họ tên bệnh nhân (xm)", "type": "text"}, {"name": "zje", "label": "Tổng tiền (zje)", "type": "text"}, {"name": "zffs", "label": "Phương thức thanh toán (zffs)", "type": "text"}]}
        submitLabel="Thu phí"
        kind="BLOCKED-NO-API"
        endpoint="DB Sett nội bộ — OutpatCharge (thu phí ngoại trú) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
