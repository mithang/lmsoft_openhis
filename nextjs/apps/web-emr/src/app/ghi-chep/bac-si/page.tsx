import { Shell } from '@/components/Shell';
import { BlysView } from '@/components/EmrRecordViews145';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-145 — dữ liệu thật EMR.API 5335 qua BFF /api/emr/* (contract dot-145). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bác sĩ / yếu tố ghi chép (Blys)</h1>
      <p className="mt-1 text-sm text-slate-600">Cây yếu tố + danh sách yếu tố/bác sĩ ghi chép thật (GetBlysTree/GetBlysGrid), thêm/sửa/xóa qua SubmitBlys/DeleteBlys.</p>
      <BlysView />
    </Shell>
  );
}
