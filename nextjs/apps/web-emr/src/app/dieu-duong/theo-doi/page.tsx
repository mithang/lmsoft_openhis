import { Shell } from '@/components/Shell';
import { NursingView } from '@/components/EmrNursingViews145';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-145 — dữ liệu thật EMR.API 5335 qua BFF /api/emr/* (contract dot-145). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phiếu theo dõi điều dưỡng</h1>
      <p className="mt-1 text-sm text-slate-600">Phiếu theo dõi (WZForm gốc, hllx=1): sinh hiệu, theo dõi diễn biến theo ca trực.</p>
      <NursingView presetHllx="1" />
    </Shell>
  );
}
