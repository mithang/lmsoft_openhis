import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /bao-cao — Báo cáo đăng ký / Thông báo mổ.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function ReportPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Báo cáo đăng ký / Thông báo mổ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Báo cáo đăng ký mổ và thông báo mổ (OpRegisterReport / ReportManage/Report.OperationNoticeReport): in thông báo mổ theo số nhập viện (zyh) và số đơn (applyno) qua Report Server.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="ReportServer.HOST + DB OR nội bộ (chỉ OR Web 5231 đọc được)"
        unlock="Chạy lại OR Web 5231 + Report Server, hoặc thêm endpoint báo cáo vào OR.API 5331."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường báo cáo gốc (số nhập viện, số đơn). Bấm “Xem báo cáo” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không in báo cáo giả.'
        fields={[
          { name: 'zyh', label: 'Số nhập viện (zyh)', placeholder: 'Số nhập viện của bệnh nhân' },
          { name: 'applyno', label: 'Số đơn (applyno)', placeholder: 'Số đơn xin mổ' },
        ]}
        submitLabel='Xem báo cáo'
        kind='BLOCKED-NO-API'
        endpoint='ReportServer.HOST + DB OR nội bộ (chỉ OR Web 5231 đọc được)'
        unlock='Chạy lại OR Web 5231 + Report Server, hoặc thêm endpoint báo cáo vào OR.API 5331.'
      />

    </Shell>
  );
}
