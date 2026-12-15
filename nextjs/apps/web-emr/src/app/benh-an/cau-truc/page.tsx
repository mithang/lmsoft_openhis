import { Shell } from '@/components/Shell';
import { StructureView } from '@/components/EmrAdminViews145';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-145 — dữ liệu thật EMR.API 5335 qua BFF /api/emr/* (contract dot-145). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cấu trúc bệnh án (Bljgh)</h1>
      <p className="mt-1 text-sm text-slate-600">Cây yếu tố cấu trúc + chi tiết thật (GetElementTree/GetElementDetail), thêm/sửa/xóa yếu tố và chi tiết.</p>
      <StructureView />
    </Shell>
  );
}
