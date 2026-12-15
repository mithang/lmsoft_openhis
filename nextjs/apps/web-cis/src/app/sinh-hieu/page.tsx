import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { CisWriteForm } from '@/components/CisWriteForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /sinh-hieu — Sinh hiệu nội trú.
 * Gốc .NET: InpatientVitalSignsController (17 action)
 */
export default async function SinhHieuPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Sinh hiệu nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">Sinh hiệu nội trú (mạch, huyết áp, nhiệt độ, SpO2): nhập, theo dõi, cảnh báo ngoài khoảng tham chiếu — giá trị nguy kịch là alert cố định.</p>
      <CisWorkspace slug="sinh-hieu" />
      <CisWriteForm slug="sinh-hieu" />
    </Shell>
  );
}
