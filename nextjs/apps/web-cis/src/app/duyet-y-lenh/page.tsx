import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { CisWriteForm } from '@/components/CisWriteForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /duyet-y-lenh — Duyệt y lệnh / Thử phản ứng.
 * Gốc .NET: OrderAuditController (35 action: submitOrderList, InputresultsSkintest, PrepareMedicineApply…)
 */
export default async function DuyetYLenhPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Duyệt y lệnh / Thử phản ứng</h1>
      <p className="mt-1 text-sm text-slate-600">Duyệt y lệnh (submitOrderList), nhập kết quả thử phản ứng da (InputresultsSkintest), chuẩn bị thuốc (PrepareMedicineApply).</p>
      <CisWorkspace slug="duyet-y-lenh" />
      <CisWriteForm slug="duyet-y-lenh" />
    </Shell>
  );
}
