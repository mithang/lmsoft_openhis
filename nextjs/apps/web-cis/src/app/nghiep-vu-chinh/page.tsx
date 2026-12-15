import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /nghiep-vu-chinh — Nghiệp vụ chính.
 * Gốc .NET: MainBusinessController (13 action)
 */
export default async function NghiepVuChinhPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nghiệp vụ chính</h1>
      <p className="mt-1 text-sm text-slate-600">Nghiệp vụ chính CIS: cửa ngõ luồng khám — đăng ký, tiếp đón, phân luồng bệnh nhân tới các khu chức năng.</p>
      <CisWorkspace slug="nghiep-vu-chinh" />
    </Shell>
  );
}
