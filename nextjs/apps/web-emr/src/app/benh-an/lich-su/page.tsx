import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BridgePanel } from '@/components/BridgePanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/lich-su — Bệnh án lịch sử.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function HistoryPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-patients');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bệnh án lịch sử</h1>
      <p className="mt-1 text-sm text-slate-600">
        Bệnh án lịch sử của bệnh nhân (PatHistoricalMedRecord): các lượt điều trị trước, đối chiếu với bệnh án hiện tại.
      </p>
      <BridgePanel route="/benh-an/lich-su" />
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}
