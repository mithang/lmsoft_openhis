import { Shell } from '@/components/Shell';
import { NursingView } from '@/components/EmrNursingViews145';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-145 — dữ liệu thật EMR.API 5335 qua BFF /api/emr/* (contract dot-145). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phiếu điều dưỡng ra viện</h1>
      <p className="mt-1 text-sm text-slate-600">Phiếu ra viện (OpenOutForm gốc) dùng phiếu điều dưỡng chung (YB) — đánh giá, hướng dẫn khi bệnh nhân ra viện.</p>
      <NursingView presetHllx="" presetNote="Phiếu ra viện gốc (OpenOutForm) ghi vào phiếu điều dưỡng chung; chọn bệnh nhân và thêm/mở phiếu bên dưới." />
    </Shell>
  );
}
