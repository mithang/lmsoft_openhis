import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /chi-dinh-phau-thuat — Chỉ định phẫu thuật.
 * Gốc .NET: OperationController (10 action)
 */
export default async function ChiDinhPhauThuatPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chỉ định phẫu thuật</h1>
      <p className="mt-1 text-sm text-slate-600">Chỉ định phẫu thuật (ssmc): đăng ký mổ, theo dõi ca mổ ngoại trú.</p>
      <CisWorkspace slug="chi-dinh-phau-thuat" />
    </Shell>
  );
}
