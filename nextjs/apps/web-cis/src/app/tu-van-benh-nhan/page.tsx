import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tu-van-benh-nhan — Tư vấn bệnh nhân ngoại trú.
 * Gốc .NET: OutpatientConsultController (15 action)
 */
export default async function TuVanBenhNhanPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tư vấn bệnh nhân ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">Tư vấn bệnh nhân ngoại trú: tiếp nhận tư vấn, theo dõi.</p>
      <CisWorkspace slug="tu-van-benh-nhan" />
    </Shell>
  );
}
