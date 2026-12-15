import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BridgePanel } from '@/components/BridgePanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /ghi-chep/in — In bệnh án.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function RecordPrintPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-record');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">In bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        In bệnh án (PrintView): bản in của ghi chép lâm sàng đã ký duyệt.
      </p>
      <BridgePanel route="/ghi-chep/in" />
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}
