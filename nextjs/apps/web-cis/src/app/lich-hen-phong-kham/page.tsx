import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { CisWriteForm } from '@/components/CisWriteForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /lich-hen-phong-kham — Lịch hẹn phòng khám / Hội chẩn.
 * Gốc .NET: ClinicApplyController (6 action) + ClinicMettingController (override Index)
 */
export default async function LichHenPhongKhamPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Lịch hẹn phòng khám / Hội chẩn</h1>
      <p className="mt-1 text-sm text-slate-600">Lịch hẹn hội chẩn (ClinicApply: GetClinicApplyGridJson, Accept, Back, EnterMetting, yczlEndOpetration) và phòng họp hội chẩn (ClinicMetting — override Index).</p>
      <CisWorkspace slug="lich-hen-phong-kham" />
      <CisWriteForm slug="lich-hen-phong-kham" />
    </Shell>
  );
}
