import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { CisWriteForm } from '@/components/CisWriteForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /hoi-chan — Hội chẩn.
 * Gốc .NET: ClinicMettingController (override Index)
 */
export default async function HoiChanPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hội chẩn</h1>
      <p className="mt-1 text-sm text-slate-600">Phòng hội chẩn (ClinicMetting): danh sách ca hội chẩn, vào phòng họp.</p>
      <CisWorkspace slug="hoi-chan" />
      <CisWriteForm slug="hoi-chan" />
    </Shell>
  );
}
