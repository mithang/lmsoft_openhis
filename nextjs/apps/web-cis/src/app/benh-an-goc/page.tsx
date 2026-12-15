import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /benh-an-goc — Bệnh án gốc.
 * Gốc .NET: OrginalController (3 action)
 */
export default async function BenhAnGocPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bệnh án gốc</h1>
      <p className="mt-1 text-sm text-slate-600">Bệnh án gốc (Orginal): tra cứu bệnh án gốc của bệnh nhân.</p>
      <CisWorkspace slug="benh-an-goc" />
    </Shell>
  );
}
