import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /bao-cao — Báo cáo khám chữa bệnh.
 * Gốc .NET: ReportController — ReportManage (7 action; Views/Report 18 file .cshtml)
 */
export default async function BaoCaoPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Báo cáo khám chữa bệnh</h1>
      <p className="mt-1 text-sm text-slate-600">Báo cáo khám chữa bệnh ngoại trú/nội trú theo khoảng ngày. Báo cáo gốc có 18 view Report — chưa có Report Server riêng cho Next.js.</p>
      <BlockedActionForm
        fields={[{"name": "ksrq", "label": "Từ ngày (ksrq)", "type": "date"}, {"name": "jsrq", "label": "Đến ngày (jsrq)", "type": "date"}]}
        submitLabel="Xem báo cáo"
        kind="BLOCKED-NO-API"
        endpoint="DB CIS nội bộ — ReportManage (chỉ CIS Web 5234 đọc được)"
        unlock="Chạy lại CIS Web 5234 (quyết RAM/shed) hoặc thêm endpoint khám ngoại trú vào CIS.API 5334."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
          <CisWorkspace slug="bao-cao" />
    </Shell>
  );
}
