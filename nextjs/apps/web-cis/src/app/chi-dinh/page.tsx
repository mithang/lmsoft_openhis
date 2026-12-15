import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { CisWriteForm } from '@/components/CisWriteForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /chi-dinh — Chỉ định / Y lệnh.
 * Gốc .NET: DoctorsAdviceController (31 action: AdviceList, AdviceStop, TransferWardStop, HistoricalOrders…)
 */
export default async function ChiDinhPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chỉ định / Y lệnh</h1>
      <p className="mt-1 text-sm text-slate-600">Y lệnh bác sĩ (AdviceList, GetPatientQuery): kê y lệnh, dừng y lệnh (AdviceStop), chuyển khoa dừng (TransferWardStop), lưu thành mẫu (saveAsTemplate).</p>
      <CisWorkspace slug="chi-dinh" />
      <CisWriteForm slug="chi-dinh" />
    </Shell>
  );
}
