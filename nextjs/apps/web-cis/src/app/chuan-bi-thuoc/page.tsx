import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /chuan-bi-thuoc — Chuẩn bị thuốc.
 * Gốc .NET: PrepareMedicineController (23 action)
 */
export default async function ChuanBiThuocPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chuẩn bị thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">Chuẩn bị thuốc nội trú (sldh): lập đơn lĩnh, đối chiếu tồn kho khoa, xác nhận chuẩn bị.</p>
      <CisWorkspace slug="chuan-bi-thuoc" />
    </Shell>
  );
}
