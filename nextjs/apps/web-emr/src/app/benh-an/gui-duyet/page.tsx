import { Shell } from '@/components/Shell';
import { CommitView } from '@/components/EmrRecordViews145';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-145 — dữ liệu thật EMR.API 5335 qua BFF /api/emr/* (contract dot-145). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Gửi duyệt bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">Gửi bệnh án sang chờ duyệt (CommitRecord) theo domain gốc; trả về được bằng BackRecord.</p>
      <CommitView mode="commit" />
    </Shell>
  );
}
