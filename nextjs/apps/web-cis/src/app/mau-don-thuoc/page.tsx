import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /mau-don-thuoc — Mẫu đơn thuốc.
 * Gốc .NET: PresTemplateController (11 action)
 */
export default async function MauDonThuocPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Mẫu đơn thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">Mẫu đơn thuốc (PresTemplate): tra cứu, áp dụng mẫu khi kê đơn.</p>
      <CisWorkspace slug="mau-don-thuoc" />
    </Shell>
  );
}
