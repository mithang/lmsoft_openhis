import { Shell } from '@/components/Shell';
import { CommitView } from '@/components/EmrRecordViews145';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-145 — dữ liệu thật EMR.API 5335 qua BFF /api/emr/* (contract dot-145). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nộp duyệt / trả bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">Nộp duyệt bệnh án (CommitRecord ở trang gửi duyệt) và trả bệnh án về trạng thái đang ghi (BackRecord) tại đây.</p>
      <CommitView mode="back" />
    </Shell>
  );
}
