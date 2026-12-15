import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BridgePanel } from '@/components/BridgePanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /dieu-duong/sau-mo — Phiếu điều dưỡng sau mổ.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function NursingSSPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-nursing');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phiếu điều dưỡng sau mổ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Phiếu điều dưỡng sau mổ (SSForm / SubmitFormSS): theo dõi sau phẫu thuật, vết mổ, giảm đau.
      </p>
      <BridgePanel route="/dieu-duong/sau-mo" />
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}
