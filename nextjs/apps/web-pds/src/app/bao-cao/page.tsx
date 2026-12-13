import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';

import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /bao-cao — Báo cáo dược.
 * Gốc .NET: Areas/ReportManage (9 controller: YpckQuery 14 action, Ypfy, Zyfytj, Outpatient, KsYpckQuery, Purchase, GqYpcx, JsYpcx, yf) + ReportController.PrintReport

 */
export default async function ReportPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Báo cáo dược</h1>
      <p className="mt-1 text-sm text-slate-600">
        Báo cáo dược: tồn kho thuốc, sử dụng thuốc theo khoa, doanh thu dược và chi phí thuốc.
      </p>

      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB PDS nội bộ — ReportManage (chỉ PDS Web 5237 đọc được) + ReportServer.HOST"
        unlock="Chạy lại PDS Web 5237 + Report Server, hoặc thêm endpoint báo cáo vào PDS.API 5337."
      />
      <BlockedActionForm
        hint='Form lọc đúng trường gốc. Bấm tìm khi chưa mở khóa chỉ hiện trạng thái chặn — không trả báo cáo giả.'
        fields={[
          { name: 'fybm', label: 'Mã dược (fybm)', placeholder: 'Mã dược báo cáo' },
          { name: 'kssj', label: 'Từ ngày (kssj)', placeholder: '' },
          { name: 'jssj', label: 'Đến ngày (jssj)', placeholder: '' },
        ]}
        submitLabel='Tìm báo cáo'
        kind="BLOCKED-NO-API"
        endpoint="DB PDS nội bộ — ReportManage (chỉ PDS Web 5237 đọc được) + ReportServer.HOST"
        unlock="Chạy lại PDS Web 5237 + Report Server, hoặc thêm endpoint báo cáo vào PDS.API 5337."
      />

    </Shell>
  );
}
