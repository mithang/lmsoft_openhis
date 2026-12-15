import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /dieu-duong-ngoai-tru — Điều dưỡng ngoại trú.
 * Gốc .NET: OutpatientNurseController (14 action)
 */
export default async function DieuDuongNgoaiTruPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Điều dưỡng ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">Công việc điều dưỡng ngoại trú: tiếp đón, hướng dẫn, theo dõi bệnh nhân chờ khám.</p>
      <CisWorkspace slug="dieu-duong-ngoai-tru" />
    </Shell>
  );
}
