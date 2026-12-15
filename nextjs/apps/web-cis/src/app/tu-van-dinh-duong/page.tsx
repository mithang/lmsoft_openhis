import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tu-van-dinh-duong — Tư vấn dinh dưỡng.
 * Gốc .NET: DietaryAdviceController — DoctorManage, chỉ kế thừa Index/Form
 */
export default async function TuVanDinhDuongPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tư vấn dinh dưỡng</h1>
      <p className="mt-1 text-sm text-slate-600">Tư vấn dinh dưỡng cho bệnh nhân ngoại trú: thực đơn, chế độ ăn.</p>
      <CisWorkspace slug="tu-van-dinh-duong" />
    </Shell>
  );
}
