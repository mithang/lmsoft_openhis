import { Shell } from '@/components/Shell';
import { HistoryView } from '@/components/EmrRecordViews145';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-145 — dữ liệu thật EMR.API 5335 qua BFF /api/emr/* (contract dot-145). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bệnh án lịch sử</h1>
      <p className="mt-1 text-sm text-slate-600">Bệnh nhân đã ra viện theo khoảng ngày (GetYcqPatients) và cây văn bản của lượt điều trị trước.</p>
      <HistoryView />
    </Shell>
  );
}
