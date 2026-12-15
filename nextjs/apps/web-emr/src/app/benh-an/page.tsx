import { Shell } from '@/components/Shell';
import { PatientsView } from '@/components/EmrRecordViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-144 parity — dữ liệu thật Manage 8016, xem lib/emr-record.ts. */
export default async function BenhAnPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bệnh nhân nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">PatInfoController (gốc .NET EMR) — danh sách bệnh nhân nội trú thật qua Manage MedicalCenterPatInfo. Bấm “Bệnh án” để xem thông tin, chẩn đoán, cây bệnh án, trang bìa.</p>
      <PatientsView />
    </Shell>
  );
}
