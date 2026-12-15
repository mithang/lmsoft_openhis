import { Shell } from '@/components/Shell';
import { DiagView } from '@/components/EmrRecordViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-144 parity — dữ liệu thật Manage 8016, xem lib/emr-record.ts. */
export default async function ChanDoanPage({ searchParams }: { searchParams: Promise<{ zyh?: string }> }) {
  const operator = await requireOperator();
  const zyh = (await searchParams).zyh ?? '';
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chẩn đoán bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">Chẩn đoán của bệnh nhân trong bệnh án (MedicalCenterDiaglist) — chỉ đọc; ghi/sửa chẩn đoán cần endpoint ghi gốc, chưa mở.</p>
      <DiagView initialZyh={zyh} />
    </Shell>
  );
}
