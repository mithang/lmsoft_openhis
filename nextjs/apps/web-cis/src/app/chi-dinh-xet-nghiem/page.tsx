import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /chi-dinh-xet-nghiem — Chỉ định xét nghiệm / CĐHA.
 * Gốc .NET: ApplyController — DoctorManage (sqdh) + MedicalRecord LisSqdhQueryForm / PacsSqdhQueryForm
 */
export default async function ChiDinhXetNghiemPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chỉ định xét nghiệm / CĐHA</h1>
      <p className="mt-1 text-sm text-slate-600">Chỉ định xét nghiệm (sqdh), LIS (LisSqdhQueryForm, GetLisSqdhGridJson) và PACS (PacsSqdhQueryForm): đăng ký, tra cứu kết quả.</p>
      <CisWorkspace slug="chi-dinh-xet-nghiem" />
    </Shell>
  );
}
