import { Shell } from '@/components/Shell';
import { NursingView } from '@/components/EmrNursingViews145';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-145 — dữ liệu thật EMR.API 5335 qua BFF /api/emr/* (contract dot-145). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phiếu điều dưỡng vào viện</h1>
      <p className="mt-1 text-sm text-slate-600">Phiếu vào viện (OpenPutForm gốc) dùng phiếu điều dưỡng chung (YB) — tiếp nhận, đánh giá ban đầu khi bệnh nhân vào viện.</p>
      <NursingView presetHllx="" presetNote="Phiếu vào viện gốc (OpenPutForm) ghi vào phiếu điều dưỡng chung; chọn bệnh nhân và thêm/mở phiếu bên dưới." />
    </Shell>
  );
}
