import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { BlockedPanel } from '@/components/BlockedPanel';
import { PrintButton } from '@/components/PrintButton';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /in-an — In ấn điều trị.
 * Gốc .NET: TreatmentPrintController (2 action) + ExceReportPrintController (5 action).
 * dot-164: dữ liệu in thật qua đúng domain gốc (GetDetailGridJson +
 * QueryExecDetailGridJson) và in được bằng trình duyệt; chỉ mẫu in
 * Report Server của bản gốc là chưa có.
 */
export default async function InAnPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">In ấn điều trị</h1>
      <p className="mt-1 text-sm text-slate-600">
        Dữ liệu phiếu điều trị và chi tiết thực hiện y lệnh từ domain gốc CIS — tra cứu theo số nhập
        viện rồi in trang này. Mẫu in Report Server của bản .NET gốc chưa dựng cho Next.js.
      </p>
      <div className="mt-3">
        <PrintButton />
      </div>
      <h2 className="mt-6 text-lg font-semibold text-slate-900">Cây bệnh nhân khu bệnh</h2>
      <CisWorkspace slug="in-an" />
      <h2 className="mt-6 text-lg font-semibold text-slate-900">Dữ liệu phiếu điều trị</h2>
      <CisWorkspace slug="in-an-dieu-tri" />
      <h2 className="mt-6 text-lg font-semibold text-slate-900">Chi tiết thực hiện y lệnh</h2>
      <CisWorkspace slug="in-an-ngoai-le" />
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chỉ còn mẫu in Report Server chưa nối"
        endpoint="Mẫu in TreatmentPrint / ExceReportPrint render qua Report Server của bản .NET gốc; portal Next.js chưa có Report Server riêng. Dữ liệu in ở trên là dữ liệu thật từ domain gốc."
        unlock="Dựng Report Server / mẫu in cho Next.js nếu cần đúng định dạng mẫu gốc; hiện in được bảng dữ liệu thật bằng nút In trang này."
      />
    </Shell>
  );
}
