import { Shell } from '@/components/Shell';
import { GhiChepView } from '@/components/EmrRecordViews145';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-145 — dữ liệu thật EMR.API 5335 qua BFF /api/emr/* (contract dot-145). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Ghi chép lâm sàng</h1>
      <p className="mt-1 text-sm text-slate-600">MedicalRecord gốc: bệnh nhân của tôi / theo khoa / danh sách bệnh án thật (GetMyPatients/GetZbqPatients/GetPatList), bấm bệnh nhân để xem cây văn bản.</p>
      <GhiChepView />
    </Shell>
  );
}
