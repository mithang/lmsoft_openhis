import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tra-thuoc-noi-tru — Trả thuốc nội trú.
 * Gốc .NET: InpatientMedReturnController (6 action)
 */
export default async function TraThuocNoiTruPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Trả thuốc nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">Trả thuốc nội trú về kho: lập phiếu trả, xác nhận.</p>
      <CisWorkspace slug="tra-thuoc-noi-tru" />
    </Shell>
  );
}
