import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tra-cuu-ngoai-tru — Tra cứu ngoại trú.
 * Gốc .NET: OutpatientQueryController (13 action)
 */
export default async function TraCuuNgoaiTruPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tra cứu ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">Tra cứu tổng hợp bệnh nhân ngoại trú theo số khám, tên, khoảng ngày khám.</p>
      <CisWorkspace slug="tra-cuu-ngoai-tru" />
    </Shell>
  );
}
