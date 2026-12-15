import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /in-an — In ấn điều trị.
 * Gốc .NET: TreatmentPrintController (2 action) + ExceReportPrintController (5 action)
 */
export default async function InAnPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">In ấn điều trị</h1>
      <p className="mt-1 text-sm text-slate-600">In phiếu điều trị (TreatmentPrint) và in báo cáo ngoại lệ (ExceReportPrint).</p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Mẫu in chưa nối — cây bệnh nhân bên dưới là dữ liệu thật"
        endpoint="Mẫu in TreatmentPrint / ExceReportPrint render qua Report Server của bản .NET gốc; portal Next.js chưa có Report Server riêng (dot-161)."
        unlock="Dựng Report Server / mẫu in cho Next.js; phần cây bệnh nhân (GetPatTree) đã đọc thật qua workspace dot-148."
      />
      <CisWorkspace slug="in-an" />
    </Shell>
  );
}
