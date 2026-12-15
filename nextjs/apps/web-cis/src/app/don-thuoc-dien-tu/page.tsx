import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /don-thuoc-dien-tu — Đơn thuốc điện tử.
 * Gốc .NET: ElectronicPrescriptionController (5 action: examForm, medicineForm, cfForm, backForm, GetGridJson)
 */
export default async function DonThuocDienTuPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đơn thuốc điện tử</h1>
      <p className="mt-1 text-sm text-slate-600">Đơn thuốc điện tử (cfForm, medicineForm, backForm): kê đơn, duyệt, thu hồi — danh sách đơn thật ở workspace bên dưới (dot-148).</p>
      <CisWorkspace slug="don-thuoc-dien-tu" />
    </Shell>
  );
}
