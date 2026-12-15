import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BridgePanel } from '@/components/BridgePanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /ghi-chep/gop — Gộp bệnh án.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function MergePage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-record');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Gộp bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Gộp bệnh án (MergeView / MergeXML): gộp nhiều văn bản bệnh án thành một bản hoàn chỉnh để in / nộp.
      </p>
      <BridgePanel route="/ghi-chep/gop" />
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}
