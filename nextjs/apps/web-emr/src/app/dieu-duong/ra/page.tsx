import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BridgePanel } from '@/components/BridgePanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /dieu-duong/ra — Phiếu điều dưỡng ra viện.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function NursingOutPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-nursing');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phiếu điều dưỡng ra viện</h1>
      <p className="mt-1 text-sm text-slate-600">
        Phiếu điều dưỡng ra viện (OpenOutForm): tổng kết chăm sóc khi bệnh nhân ra viện.
      </p>
      <BridgePanel route="/dieu-duong/ra" />
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}
