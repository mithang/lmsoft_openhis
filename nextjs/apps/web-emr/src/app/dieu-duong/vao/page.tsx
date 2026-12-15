import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BridgePanel } from '@/components/BridgePanel';
import { requireOperator } from '@/lib/require-operator';
import { findBlocked } from '@/lib/blocked';

export const dynamic = 'force-dynamic';

/**
 * /dieu-duong/vao — Phiếu điều dưỡng vào viện.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function NursingInPage() {
  const operator = await requireOperator();
  const blocked = findBlocked('emr-nursing');
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phiếu điều dưỡng vào viện</h1>
      <p className="mt-1 text-sm text-slate-600">
        Phiếu điều dưỡng vào viện (OpenPutForm): tiếp nhận, đánh giá ban đầu khi bệnh nhân vào viện.
      </p>
      <BridgePanel route="/dieu-duong/vao" />
      <BlockedPanel
        kind={blocked?.kind ?? 'BLOCKED-NO-API'}
        title="Chưa tải được dữ liệu"
        endpoint={blocked?.endpoint ?? ''}
        unlock={blocked?.unlock}
      />

    </Shell>
  );
}
