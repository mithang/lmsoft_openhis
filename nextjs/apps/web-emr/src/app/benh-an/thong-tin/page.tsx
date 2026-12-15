import { Shell } from '@/components/Shell';
import { PatientDetailView } from '@/components/EmrRecordViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-144 parity — dữ liệu thật Manage 8016, xem lib/emr-record.ts. */
export default async function ThongTinPage({ searchParams }: { searchParams: Promise<{ zyh?: string }> }) {
  const operator = await requireOperator();
  const zyh = (await searchParams).zyh ?? '';
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thông tin bệnh nhân</h1>
      <p className="mt-1 text-sm text-slate-600">PatInfoController — thông tin hành chính/điều trị của một lượt nội trú theo số nhập viện, dữ liệu thật MedicalCenterPatInfo.</p>
      <PatientDetailView initialZyh={zyh} />
    </Shell>
  );
}
